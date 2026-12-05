import { useState } from 'react'
import { Check, ExternalLink, History, Loader2, Mail, MessageCircle, MessageSquare, Phone, Undo2 } from 'lucide-react'
import { CONTACT_CHANNELS, CONTACT_RESULTS } from '../../config'
import { channelLabel, gmailLink, resultOf, whatsappLink, whatsappNumber } from '../../domain/contacts'
import InfoTip from '../../components/InfoTip'
import { HELP } from '../../lib/help'

const CHANNEL_ICONS = { llamada: Phone, whatsapp: MessageCircle, sms: MessageSquare, correo: Mail }
const MANUAL_RESULTS = CONTACT_RESULTS.filter((result) => !result.auto)
const EMAIL_SUBJECT = 'Su crédito de consumo preaprobado'
const dateFormat = new Intl.DateTimeFormat('es-PE', { dateStyle: 'short', timeStyle: 'short' })
const fieldClass = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100'
const primaryButton = 'inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40'

function HistoryItem({ record, onCancel }) {
  const [confirming, setConfirming] = useState(false)
  const [state, setState] = useState({ busy: false, error: '' })
  const outcome = resultOf(record.resultado)

  async function cancel() {
    setState({ busy: true, error: '' })
    try {
      await onCancel(record.id)
    } catch (e) {
      setState({ busy: false, error: e.message })
      setConfirming(false)
    }
  }

  return (
    <li className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${outcome.badge}`}>{outcome.label}</span>
        <span className="text-[10px] text-slate-400">{channelLabel(record.canal)} · {dateFormat.format(new Date(record.fecha))}</span>
      </div>
      {record.nota && <p className="mt-1 text-slate-600">{record.nota}</p>}
      <div className="mt-1.5 flex items-center justify-end gap-2 text-[11px]">
        {confirming ? (
          <>
            <span className="text-slate-600">¿Anular este registro?</span>
            <button className="rounded-md bg-red-50 px-2 py-1 font-semibold text-red-700 hover:bg-red-200 disabled:opacity-50" disabled={state.busy} onClick={cancel} type="button">Sí, anular</button>
            <button className="rounded-md px-2 py-1 text-slate-500 hover:bg-slate-100" onClick={() => setConfirming(false)} type="button">No</button>
          </>
        ) : (
          <button className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-slate-400 transition hover:bg-red-50 hover:text-red-700" onClick={() => setConfirming(true)} type="button">
            <Undo2 aria-hidden="true" size={12} /> Anular
          </button>
        )}
      </div>
      {state.error && <p className="mt-1 text-[11px] text-red-600" role="alert">{state.error}</p>}
    </li>
  )
}

// Abre WhatsApp o Gmail con el mensaje listo y deja el envío registrado en el historial
function SendPanel({ channel, clientId, message, onRegister }) {
  const [to, setTo] = useState('')
  const [text, setText] = useState(message)
  const [state, setState] = useState({ busy: false, error: '', done: '' })
  const isWhatsapp = channel === 'whatsapp'
  const number = isWhatsapp ? whatsappNumber(to) : null
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to.trim())
  const ready = (isWhatsapp ? number : validEmail) && text.trim()

  async function send() {
    if (!ready) return
    // se abre antes de cualquier await para que el navegador no lo bloquee como ventana emergente
    window.open(isWhatsapp ? whatsappLink(number, text.trim()) : gmailLink(to.trim(), EMAIL_SUBJECT, text.trim()), '_blank', 'noopener')
    setState({ busy: true, error: '', done: '' })
    try {
      await onRegister({ cliente: clientId, canal: channel, resultado: 'enviado', nota: isWhatsapp ? `WhatsApp a +${number}` : `Correo a ${to.trim()}` })
      setState({ busy: false, error: '', done: 'Envío registrado. Si al final no lo enviaste, anúlalo en el historial.' })
    } catch (error) {
      setState({ busy: false, error: error.message, done: '' })
    }
  }

  return (
    <div className="space-y-2 rounded-lg border border-teal-100 bg-teal-50 p-3">
      <label className="block">
        <span className="mb-1 block text-[11px] font-semibold text-slate-600">{isWhatsapp ? 'Número de WhatsApp' : 'Correo del cliente'}</span>
        <input
          autoComplete="off"
          className={fieldClass}
          inputMode={isWhatsapp ? 'tel' : 'email'}
          onChange={(event) => setTo(event.target.value)}
          placeholder={isWhatsapp ? '987 654 321' : 'cliente@correo.com'}
          type={isWhatsapp ? 'tel' : 'email'}
          value={to}
        />
        {to && !(isWhatsapp ? number : validEmail) && (
          <span className="mt-1 block text-[10px] text-amber-700">{isWhatsapp ? 'Celular de 9 dígitos, o con código de país' : 'Revisa el correo'}</span>
        )}
      </label>
      <label className="block">
        <span className="mb-1 block text-[11px] font-semibold text-slate-600">Mensaje</span>
        <textarea className={`${fieldClass} min-h-24 resize-y leading-5`} maxLength="1000" onChange={(event) => setText(event.target.value)} value={text} />
      </label>
      <button className={primaryButton} disabled={!ready || state.busy} onClick={send} type="button">
        {state.busy ? <Loader2 aria-hidden="true" className="animate-spin" size={14} /> : <ExternalLink aria-hidden="true" size={14} />}
        {isWhatsapp ? 'Abrir WhatsApp y registrar' : 'Abrir en Gmail y registrar'}
      </button>
      {state.done && <p className="text-[11px] text-teal-800">{state.done}</p>}
      {state.error && <p className="text-[11px] text-red-600" role="alert">{state.error}</p>}
    </div>
  )
}

export default function ContactLog({ clientId, message, history = [], onRegister, onCancel }) {
  const [channel, setChannel] = useState('llamada')
  const [result, setResult] = useState('')
  const [note, setNote] = useState('')
  const [state, setState] = useState({ saving: false, error: '' })
  const sends = channel === 'whatsapp' || channel === 'correo'

  async function submit(event) {
    event.preventDefault()
    if (!result) return
    setState({ saving: true, error: '' })
    try {
      await onRegister({ cliente: clientId, canal: channel, resultado: result, nota: note.trim() })
      setResult('')
      setNote('')
      setState({ saving: false, error: '' })
    } catch (error) {
      setState({ saving: false, error: error.message })
    }
  }

  return (
    <section aria-label="Registro de contacto" className="space-y-3 rounded-xl border border-slate-200 p-3.5">
      <p className="flex items-center gap-1.5 text-xs font-bold text-slate-700">Registrar contacto <InfoTip text={HELP.contact} /></p>
      <div className="grid grid-cols-4 gap-1 rounded-lg bg-slate-100 p-1" role="group" aria-label="Canal">
        {CONTACT_CHANNELS.map(({ key, label }) => {
          const Icon = CHANNEL_ICONS[key]
          const active = channel === key
          return (
            <button
              aria-pressed={active}
              className={`flex flex-col items-center gap-1 rounded-md px-1 py-2 text-[11px] font-semibold transition ${active ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              key={key}
              onClick={() => setChannel(key)}
              type="button"
            >
              <Icon aria-hidden="true" size={16} />
              {label}
            </button>
          )
        })}
      </div>

      {sends && <SendPanel channel={channel} clientId={clientId} key={channel} message={message} onRegister={onRegister} />}

      <form className="space-y-2.5" onSubmit={submit}>
        <p className="text-[11px] font-semibold text-slate-600">{sends ? '¿Qué respondió?' : 'Resultado'}</p>
        <div className="flex flex-wrap gap-1.5">
          {MANUAL_RESULTS.map(({ key, label, badge }) => {
            const active = result === key
            return (
              <button
                aria-pressed={active}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${active ? `${badge} border-transparent ring-2 ring-teal-600` : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'}`}
                key={key}
                onClick={() => setResult(active ? '' : key)}
                type="button"
              >
                {active && <Check aria-hidden="true" size={12} />}
                {label}
              </button>
            )
          })}
        </div>
        <label className="sr-only" htmlFor="contact-note">Nota</label>
        <textarea className={`${fieldClass} min-h-14 resize-y`} id="contact-note" maxLength="500" onChange={(event) => setNote(event.target.value)} placeholder="Qué dijo el cliente (opcional)" value={note} />
        <button className={primaryButton} disabled={!result || state.saving} type="submit">
          {state.saving ? <Loader2 aria-hidden="true" className="animate-spin" size={14} /> : <Check aria-hidden="true" size={14} />}
          Guardar contacto
        </button>
        {state.error && <p className="text-[11px] text-red-600" role="alert">{state.error}</p>}
      </form>

      <div>
        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-700"><History aria-hidden="true" size={14} /> Historial</p>
        {history.length ? (
          <ol className="space-y-2">
            {[...history].reverse().map((record) => <HistoryItem key={record.id} onCancel={onCancel} record={record} />)}
          </ol>
        ) : <p className="text-xs text-slate-400">Aún no se le ha contactado.</p>}
      </div>
    </section>
  )
}
