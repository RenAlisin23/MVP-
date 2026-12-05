import { CONTACT_CHANNELS, CONTACT_RESULTS } from '../config'

export const resultOf = (key) => CONTACT_RESULTS.find((result) => result.key === key)
export const channelLabel = (key) => CONTACT_CHANNELS.find((channel) => channel.key === key)?.label ?? key

// Historial por cliente, del más antiguo al más reciente
export function historyByClient(records) {
  const byClient = new Map()
  for (const record of records) {
    if (!byClient.has(record.cliente)) byClient.set(record.cliente, [])
    byClient.get(record.cliente).push(record)
  }
  return byClient
}

// Probabilidad del modelo ajustada por la última respuesta del cliente
export function adjustedProbability(probability, lastResult) {
  const result = resultOf(lastResult)
  if (!result) return probability
  if (result.oddsFactor == null) return 1
  const odds = (probability / (1 - probability)) * result.oddsFactor
  return odds / (1 + odds)
}

export const STATUS_FILTERS = [
  { value: 'pendiente', label: 'Por contactar' },
  { value: 'gestion', label: 'En gestión' },
  { value: 'cerrado', label: 'Crédito cerrado' },
  { value: 'no_interesado', label: 'No le interesa' },
]

export function statusGroup(lastResult) {
  if (!lastResult) return 'pendiente'
  if (lastResult === 'cerrado' || lastResult === 'no_interesado') return lastResult
  return 'gestion'
}

export function contactFunnel(records) {
  const last = [...historyByClient(records).values()].map((history) => history.at(-1).resultado)
  const byChannel = CONTACT_CHANNELS.map((channel) => {
    const attempts = records.filter((record) => record.canal === channel.key)
    const answered = attempts.filter((record) => record.resultado !== 'no_contesto').length
    return { canal: channel.label, intentos: attempts.length, respuesta: attempts.length ? answered / attempts.length : 0 }
  })
  return {
    contacted: last.length,
    answered: last.filter((result) => result !== 'no_contesto').length,
    interested: last.filter((result) => result === 'interesado').length,
    closed: last.filter((result) => result === 'cerrado').length,
    byChannel,
  }
}
