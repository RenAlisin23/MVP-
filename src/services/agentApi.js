import { request } from './http'

// Pregunta al asistente (Claude Code de la PC del servicio) sobre un cliente: ficha, razones e historial
export async function askAgent({ question, client, reasons, history }) {
  const data = await request('/agente', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pregunta: question, cliente: client, razones: reasons ?? [], historial: history ?? [] }),
  })
  return data.respuesta
}
