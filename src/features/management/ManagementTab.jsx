import { useMemo } from 'react'
import { ArrowUpRight, BadgeCheck, CheckCircle2, CircleDollarSign, HandCoins, MessageSquareReply, PhoneCall, ThumbsUp } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { tooltipStyle, useTheme } from '../../lib/theme'
import EmptyState from '../../components/EmptyState'
import KpiCard from '../../components/KpiCard'
import { contactFunnel } from '../../domain/contacts'
import { currency, formatPct, integerFormat, numberFormat } from '../../lib/format'
import CampaignCharts from './CampaignCharts'
import GainTreemap from './GainTreemap'
import PaymentSimulator from './PaymentSimulator'
import InfoTip from '../../components/InfoTip'
import { HELP } from '../../lib/help'

const inputClass = 'w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100'
const average = (rows, key) => (rows.length ? rows.reduce((total, row) => total + (row[key] ?? 0), 0) / rows.length : 0)

export default function ManagementTab({ campaign, metrics, curve, gainByProfile, gainBlocks, settings, onSettings, records }) {
  const { chart } = useTheme()
  const funnel = useMemo(() => contactFunnel(records), [records])
  const simulatorDefaults = useMemo(() => ({
    amount: Math.round(average(campaign, 'MONTO_SUGERIDO') / 100) * 100,
    months: Math.round(average(campaign, 'PLAZO_SUGERIDO_MESES')) || 12,
    rate: Math.round(average(campaign, 'TASA_OFERTA') * 2) / 2,
    income: Math.round(average(campaign, 'INGRESO') / 100) * 100,
  }), [campaign])

  return (
    <div className="space-y-5">
      <section aria-label="Supuestos financieros" className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 sm:p-5">
        <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-800 sm:col-span-2">Supuestos del banco <InfoTip text={HELP.assumptions} /></h2>
        <label>
          <span className="mb-2 block text-xs font-semibold text-slate-600">Costo por contacto (S/)</span>
          <input className={inputClass} min="0" onChange={(event) => onSettings({ contactCost: Math.max(0, Number(event.target.value) || 0) })} step="0.1" type="number" value={settings.contactCost} />
        </label>
        <label>
          <span className="mb-2 block text-xs font-semibold text-slate-600">Margen neto sobre el monto prestado (%)</span>
          <input className={inputClass} min="0" onChange={(event) => onSettings({ marginPct: Math.max(0, Number(event.target.value) || 0) })} step="0.1" type="number" value={settings.marginPct} />
        </label>
      </section>

      <section aria-label="Resultados esperados" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <KpiCard detail={`${numberFormat.format(metrics.baselineCredits)} si se contactara al azar`} help={HELP.expectedCredits} icon={BadgeCheck} label="Créditos esperados" tone="slate" value={numberFormat.format(metrics.expectedCredits)} />
        <KpiCard detail="Frente a contactar al azar" help={HELP.extraGain} icon={ArrowUpRight} label="Ganancia extra" tone={metrics.extraGain >= 0 ? 'green' : 'red'} value={currency.format(metrics.extraGain)} />
        <KpiCard detail={`Ya descontados ${currency.format(campaign.length * settings.contactCost)} de contacto`} help={HELP.netProfit} icon={CircleDollarSign} label="Utilidad neta" value={currency.format(metrics.modelUtility)} />
        <KpiCard detail={`Promedio de ${integerFormat.format(campaign.length)} clientes en campaña`} help={HELP.avgAmount} icon={HandCoins} label="Monto sugerido" tone="slate" value={currency.format(metrics.averageTicket)} />
      </section>

      <GainTreemap blocks={gainBlocks} />

      <CampaignCharts curve={curve} gainByProfile={gainByProfile} />

      <section aria-label="Gestión comercial" className="grid min-w-0 gap-5 xl:grid-cols-5">
        <article className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 xl:col-span-3">
          <div>
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-800">Gestión de contactos <InfoTip text={HELP.funnel} /></h2>
            <p className="mt-1 text-xs text-slate-500">Según lo registrado por los asesores (último resultado de cada cliente)</p>
          </div>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <KpiCard icon={PhoneCall} label="Contactados" tone="slate" value={integerFormat.format(funnel.contacted)} />
            <KpiCard detail={funnel.contacted ? `${formatPct(funnel.answered / funnel.contacted)} de los contactados` : null} icon={MessageSquareReply} label="Respondieron" tone="slate" value={integerFormat.format(funnel.answered)} />
            <KpiCard icon={ThumbsUp} label="Interesados" tone="amber" value={integerFormat.format(funnel.interested)} />
            <KpiCard detail={funnel.contacted ? `${formatPct(funnel.closed / funnel.contacted)} de los contactados` : null} icon={CheckCircle2} label="Créditos cerrados" tone="green" value={integerFormat.format(funnel.closed)} />
          </div>
          <div className="h-56 min-w-0">
            {!funnel.contacted ? <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-slate-200"><EmptyState message="Aún no hay contactos registrados. La tasa de respuesta por canal aparece cuando los asesores registran resultados." /></div> : (
            <ResponsiveContainer height="100%" width="100%">
              <BarChart data={funnel.byChannel} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
                <CartesianGrid stroke={chart.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="canal" tick={{ fill: chart.tick, fontSize: 11 }} />
                <YAxis domain={[0, 1]} tick={{ fill: chart.tick, fontSize: 11 }} tickFormatter={(value) => `${Math.round(value * 100)}%`} />
                <Tooltip {...tooltipStyle(chart)} formatter={(value, _name, item) => [`${formatPct(value)} (${item.payload.intentos} intentos)`, 'Respuesta']} />
                <Bar dataKey="respuesta" fill={chart.primary} name="Tasa de respuesta" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            )}
          </div>
        </article>
        <div className="xl:col-span-2">
          <PaymentSimulator defaults={simulatorDefaults} />
        </div>
      </section>
    </div>
  )
}
