import { adjustedProbability, statusGroup } from './contacts'

export const SEGMENTS = [
  { key: 'alta', label: 'Alta', color: '#0F766E', badge: 'bg-teal-50 text-teal-800' },
  { key: 'media', label: 'Media', color: '#D97706', badge: 'bg-amber-50 text-amber-800' },
  { key: 'baja', label: 'Baja', color: '#64748B', badge: 'bg-slate-100 text-slate-600' },
]
export const segmentOf = (key) => SEGMENTS.find((segment) => segment.key === key) ?? SEGMENTS[2]

export const PROFILES = ['Multibanco', 'Usuario de tarjeta', 'Exclusivo del banco', 'Tradicional']
export const PRODUCTS = ['Préstamo personal', 'Compra de deuda']

// PROB_MODELO: salida del modelo. PROBABILIDAD: ajustada por la última respuesta del cliente (ordena la campaña).
// Ganancia esperada de ofrecerle el crédito: probabilidad × monto sugerido × margen
export function enrichClients(clients, marginPct, history) {
  return clients
    .map((client) => {
      const lastResult = history.get(client.ID_REGISTRO)?.at(-1).resultado ?? null
      const probability = adjustedProbability(client.PROBABILIDAD, lastResult)
      return {
        ...client,
        PROB_MODELO: client.PROBABILIDAD,
        PROBABILIDAD: probability,
        ULTIMO_RESULTADO: lastResult,
        ESTADO: statusGroup(lastResult),
        GANANCIA_ESPERADA: probability * (client.MONTO_SUGERIDO ?? 0) * (marginPct / 100),
        RIESGO_ETICO: client.SEMAFORO === 'Rojo',
      }
    })
    .sort((a, b) => b.PROBABILIDAD - a.PROBABILIDAD)
}

// Conserva el orden de probabilidad (de mayor a menor)
export function filterPool(rows, settings) {
  return rows.filter((row) => (
    (!settings.excludeRed || !row.RIESGO_ETICO)
    && (!settings.segment || row.SEGMENTO === settings.segment)
    && (!settings.profile || row.PERFIL === settings.profile)
    && (!settings.product || row.PRODUCTO_SUGERIDO === settings.product)
    && (!settings.onlyLeak || row.ALERTA_FUGA)
    && (!settings.status || row.ESTADO === settings.status)
  ))
}

export const campaignSize = (pool, capacity) => (pool.length ? Math.max(1, Math.ceil(pool.length * capacity / 100)) : 0)

const sum = (rows, pick) => rows.reduce((total, row) => total + pick(row), 0)

const mean = (rows, pick) => (rows.length ? sum(rows, pick) / rows.length : 0)

// "Al azar" = contactar la misma cantidad de clientes elegidos al azar de la misma cartera
export function campaignMetrics(campaign, pool, { contactCost }) {
  const expectedCredits = sum(campaign, (row) => row.PROBABILIDAD)
  const modelUtility = sum(campaign, (row) => row.GANANCIA_ESPERADA) - campaign.length * contactCost
  const baselineUtility = campaign.length * (mean(pool, (row) => row.GANANCIA_ESPERADA) - contactCost)
  return {
    expectedCredits,
    baselineCredits: campaign.length * mean(pool, (row) => row.PROBABILIDAD),
    modelUtility,
    extraGain: modelUtility - baselineUtility,
    averageTicket: campaign.length ? sum(campaign, (row) => row.MONTO_SUGERIDO ?? 0) / campaign.length : 0,
    leakAlerts: campaign.filter((row) => row.ALERTA_FUGA).length,
  }
}

// Utilidad acumulada contactando al x % con mayor probabilidad vs. al azar
export function profitCurve(pool, { contactCost }) {
  if (!pool.length) return []
  const prefix = [0]
  for (const row of pool) prefix.push(prefix.at(-1) + row.GANANCIA_ESPERADA)
  const randomGain = prefix.at(-1) / pool.length
  return Array.from({ length: 20 }, (_, i) => {
    const percentage = (i + 1) * 5
    const count = campaignSize(pool, percentage)
    return {
      porcentaje: `${percentage}%`,
      modelo: prefix[count] - count * contactCost,
      azar: count * (randomGain - contactCost),
    }
  })
}

export function gainBy(campaign, key) {
  const totals = new Map()
  for (const row of campaign) totals.set(row[key], (totals.get(row[key]) || 0) + row.GANANCIA_ESPERADA)
  return [...totals].map(([grupo, ganancia]) => ({ grupo, ganancia })).sort((a, b) => b.ganancia - a.ganancia)
}

// Ganancia esperada por perfil y producto (bloques del treemap), de mayor a menor
export function gainByProfileProduct(campaign) {
  const totals = new Map()
  for (const row of campaign) {
    const key = `${row.PERFIL}|${row.PRODUCTO_SUGERIDO}`
    const block = totals.get(key) ?? { perfil: row.PERFIL, name: row.PRODUCTO_SUGERIDO, size: 0, clientes: 0 }
    block.size += row.GANANCIA_ESPERADA
    block.clientes += 1
    totals.set(key, block)
  }
  return [...totals.values()].filter((block) => block.size > 0).sort((a, b) => b.size - a.size)
}

export function probabilityDistribution(rows) {
  const bins = Array.from({ length: 10 }, (_, i) => ({ rango: `${i * 10}–${(i + 1) * 10}%`, clientes: 0 }))
  for (const row of rows) bins[Math.min(9, Math.floor(row.PROB_MODELO * 10))].clientes += 1
  return bins
}

// Cuota de un préstamo francés con tasa efectiva anual (TEA, %)
export function monthlyPayment(amount, teaPct, months) {
  if (!amount || !months) return 0
  const rate = (1 + teaPct / 100) ** (1 / 12) - 1
  return rate === 0 ? amount / months : amount * rate / (1 - (1 + rate) ** -months)
}
