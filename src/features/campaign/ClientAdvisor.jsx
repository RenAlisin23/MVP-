import { useState } from 'react'
import { AlertTriangle, ChevronDown, Copy, ShieldCheck, Sparkles } from 'lucide-react'
import EmptyState from '../../components/EmptyState'
import { segmentOf } from '../../domain/campaign'
import { OBJECTIONS, getObjectionReply, getScript } from '../../domain/advisor'
import { formatMoney, formatPct, formatRate } from '../../lib/format'
import AgentChat from './AgentChat'
import ContactLog from './ContactLog'
import InfoTip from '../../components/InfoTip'
import { HELP } from '../../lib/help'

const SEMAFORO_STYLE = { Verde: 'text-emerald-700', 'Ámbar': 'text-amber-700', Rojo: 'text-red-700' }

function Fact({ label, value, className = 'text-slate-800' }) {
  return (
    <div className="rounded-lg bg-white px-3 py-2">
      <p className="text-[10px] font-semibold tracking-wide text-slate-500 uppercase">{label}</p>
      <p className={`mt-0.5 text-sm font-bold ${className}`}>{value}</p>
    </div>
  )
}

// key={cliente} desde el padre: al cambiar de cliente se reinicia el estado local
export default function ClientAdvisor({ client, reasons, history, onRegister, onCancel }) {
  const [objection, setObjection] = useState('')
  const [copyMessage, setCopyMessage] = useState('')

  if (!client) {
    return (
      <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <EmptyState message="Selecciona un cliente de la campaña." />
      </article>
    )
  }

  const segment = segmentOf(client.SEGMENTO)

  async function copyScript() {
    try {
      await navigator.clipboard.writeText(getScript(client))
      setCopyMessage('Guion copiado.')
    } catch {
      setCopyMessage('No se pudo copiar; selecciona el texto manualmente.')
    }
  }

  return (
    <article className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 xl:sticky xl:top-[7.5rem] xl:max-h-[calc(100vh-8.5rem)] xl:overflow-y-auto xl:overscroll-contain" id="ficha-cliente">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-slate-800">{client.ID_REGISTRO}</p>
          <p className="text-xs text-slate-500">{client.PERFIL} · {client.PRODUCTO_SUGERIDO}</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-teal-800">{formatPct(client.PROBABILIDAD)}</p>
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${segment.badge}`}>Prioridad {segment.label.toLowerCase()}</span>
          {client.PROBABILIDAD !== client.PROB_MODELO && (
            <p className="mt-1 text-[10px] text-slate-400">Modelo {formatPct(client.PROB_MODELO)}, ajustada por su respuesta</p>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-700"><Sparkles className="text-teal-700" size={14} /> Por qué contactarlo <InfoTip text={HELP.why} /></p>
        {reasons
          ? <ul className="list-disc space-y-1 pl-4 text-xs leading-5 text-slate-700">{reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
          : <p className="text-xs text-slate-400">Cargando…</p>}
        {client.ALERTA_FUGA
          ? <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-red-700"><AlertTriangle size={13} /> Riesgo de fuga: menos del 20 % de su deuda está con el banco y tiene consumo en 2 o más entidades</p>
          : <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-700"><ShieldCheck size={13} /> Sin señales de fuga</p>}
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2 sm:grid-cols-3">
        <Fact label="Ingreso mensual" value={formatMoney(client.INGRESO)} />
        <Fact label="Deuda total" value={formatMoney(client.DEUDA_TOTAL)} />
        <Fact label="En otros bancos" value={formatMoney(client.DEUDA_OTROS_BANCOS)} />
        <Fact label="Cuotas pagadas" value={formatRate(client.PCT_CUOTAS_PAGADAS)} />
        <Fact label="Tasa actual" value={formatRate(client.TASA_ACTUAL)} />
        <Fact className={SEMAFORO_STYLE[client.SEMAFORO]} label="Capacidad de pago" value={client.SEMAFORO} />
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-bold text-slate-700">Guion de llamada <InfoTip text={HELP.script} /></p>
          <button className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-50" onClick={copyScript} type="button">
            <Copy aria-hidden="true" size={13} /> Copiar
          </button>
        </div>
        <p className="rounded-lg border border-slate-200 p-3 text-xs leading-5 text-slate-600">{getScript(client)}</p>
        {copyMessage && <p aria-live="polite" className="mt-1.5 text-[11px] text-teal-700">{copyMessage}</p>}
      </div>

      <div>
        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-700">Objeciones frecuentes <InfoTip text={HELP.objections} /></p>
        <div className="space-y-2">
          {OBJECTIONS.map((item) => (
            <button
              className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left text-xs transition ${objection === item.key ? 'border-teal-300 bg-teal-50 text-teal-900' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
              key={item.key}
              onClick={() => setObjection(objection === item.key ? '' : item.key)}
              type="button"
            >
              <span>{item.label}</span>
              <ChevronDown aria-hidden="true" className={`shrink-0 transition ${objection === item.key ? 'rotate-180' : ''}`} size={14} />
            </button>
          ))}
        </div>
        {objection && <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">{getObjectionReply(client, objection)}</p>}
      </div>

      <ContactLog clientId={client.ID_REGISTRO} history={history} message={getScript(client)} onCancel={onCancel} onRegister={onRegister} />

      <AgentChat client={client} history={history} reasons={reasons} />
    </article>
  )
}
