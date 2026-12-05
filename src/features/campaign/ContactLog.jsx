import { useState } from 'react'
import { History, Mail, MessageCircle, MessageSquare, Phone } from 'lucide-react'
import { CONTACT_CHANNELS, CONTACT_RESULTS } from '../../config'
import { channelLabel, resultOf } from '../../domain/contacts'

const CHANNEL_ICONS = { llamada: Phone, whatsapp: MessageCircle, sms: MessageSquare, correo: Mail }
const dateFormat = new Intl.DateTimeFormat('es-PE', { dateStyle: 'short', timeStyle: 'short' })

export default function ContactLog({ clientId, history = [], onRegister }) {
  const [channel, setChannel] = useState('llamada')
  const [result, setResult] = useState('')
  const [note, setNote] = useState('')
  const [state, setState] = useState({ saving: false, error: '' })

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
      <form className="space-y-3" onSubmit={submit}>
        <p className="text-xs font-bold text-slate-700">Registrar contacto</p>
        <div className="grid grid-cols-4 gap-1.5">
          {CONTACT_CHANNELS.map(({ key, label }) => {
            const Icon = CHANNEL_ICONS[key]
            return (
              <button
                aria-pressed={channel === key}
                className={`flex flex-col items-center gap-1 rounded-lg border px-2 py-2 text-[11px] font-semibold transition ${channel === key ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                key={key}
                onClick={() => setChannel(key)}
                type="button"
              >
                <Icon aria-hidden="true" size={15} /> {label}
              </button>
            )
          })}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CONTACT_RESULTS.map(({ key, label }) => (
            <button
              aria-pressed={result === key}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${result === key ? 'border-teal-600 bg-teal-700 text-white' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
              key={key}
              onClick={() => setResult(key)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
        <textarea
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-teal-600"
          maxLength="500"
          onChange={(event) => setNote(event.target.value)}
          placeholder="Qué dijo el cliente (opcional)"
          rows="2"
          value={note}
        />
        {state.error && <p className="text-[11px] text-red-600" role="alert">{state.error}</p>}
        <button className="w-full rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-40" disabled={!result || state.saving} type="submit">
          {state.saving ? 'Guardando…' : 'Guardar contacto'}
        </button>
      </form>

      <div>
        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-700"><History aria-hidden="true" size={14} /> Historial</p>
        {history.length ? (
          <ol className="space-y-2">
            {[...history].reverse().map((record) => {
              const outcome = resultOf(record.resultado)
              return (
                <li className="rounded-lg bg-slate-50 px-3 py-2 text-xs" key={record.id}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${outcome.badge}`}>{outcome.label}</span>
                    <span className="text-[10px] text-slate-400">{channelLabel(record.canal)} · {dateFormat.format(new Date(record.fecha))}</span>
                  </div>
                  {record.nota && <p className="mt-1 text-slate-600">{record.nota}</p>}
                </li>
              )
            })}
          </ol>
        ) : <p className="text-xs text-slate-400">Aún no se le ha contactado.</p>}
      </div>
    </section>
  )
}
