import { useState } from 'react'
import { Bot, Loader2, Send } from 'lucide-react'
import InfoTip from '../../components/InfoTip'
import { HELP } from '../../lib/help'
import { askAgent } from '../../services/agentApi'

const SUGGESTIONS = ['¿Qué le ofrezco y cómo abro la llamada?', '¿Qué hago si dice que otro banco le da menor tasa?', '¿Le conviene compra de deuda?']

export default function AgentChat({ client, reasons, history }) {
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState([])
  const [state, setState] = useState({ loading: false, error: '' })

  async function ask(text) {
    const asked = text.trim()
    if (!asked || state.loading) return
    setState({ loading: true, error: '' })
    try {
      const answer = await askAgent({ question: asked, client, reasons, history })
      setMessages((current) => [...current, { question: asked, answer }])
      setQuestion('')
      setState({ loading: false, error: '' })
    } catch (error) {
      setState({ loading: false, error: error.message })
    }
  }

  return (
    <section aria-label="Asistente IA" className="space-y-3 rounded-xl border border-slate-200 p-3.5">
      <p className="flex items-center gap-1.5 text-xs font-bold text-slate-700"><Bot className="text-teal-700" size={15} /> Asistente IA <InfoTip align="right" text={HELP.agent} /></p>
      {messages.map((message) => (
        <div className="space-y-1.5 text-xs leading-5" key={message.question}>
          <p className="ml-6 rounded-lg bg-slate-100 px-3 py-2 text-slate-700">{message.question}</p>
          <p className="mr-6 whitespace-pre-line rounded-lg border border-teal-100 bg-teal-50 px-3 py-2 text-slate-700">{message.answer}</p>
        </div>
      ))}
      {!messages.length && (
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTIONS.map((suggestion) => (
            <button className="rounded-full border border-slate-200 px-2.5 py-1 text-[11px] text-slate-600 hover:bg-slate-50 disabled:opacity-40" disabled={state.loading} key={suggestion} onClick={() => ask(suggestion)} type="button">
              {suggestion}
            </button>
          ))}
        </div>
      )}
      {state.loading && <p className="flex items-center gap-1.5 text-xs text-slate-500"><Loader2 className="animate-spin" size={13} /> Pensando…</p>}
      {state.error && <p className="text-[11px] text-red-600" role="alert">{state.error}</p>}
      <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); ask(question) }}>
        <label className="sr-only" htmlFor="agent-question">Pregunta al asistente</label>
        <input autoComplete="off" className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-teal-600" id="agent-question" maxLength="500" onChange={(event) => setQuestion(event.target.value)} placeholder="Pregunta sobre este cliente…" value={question} />
        <button aria-label="Enviar pregunta" className="inline-flex items-center rounded-lg bg-teal-700 px-3 text-white hover:bg-teal-800 disabled:opacity-40" disabled={!question.trim() || state.loading} type="submit">
          <Send aria-hidden="true" size={15} />
        </button>
      </form>
    </section>
  )
}
