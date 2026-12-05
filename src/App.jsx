import { useMemo, useState } from 'react'
import Papa from 'papaparse'
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  Check,
  ChevronDown,
  CircleDollarSign,
  Copy,
  Database,
  FileUp,
  Filter,
  Gauge,
  HandCoins,
  Headphones,
  MessageCircle,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

const PREDICTION_COLUMNS = ['ID_REGISTRO', 'PROBABILIDAD']
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

// Cartera cruda (columnas del reto) -> probabilidades del modelo de servicio/api.py
const TOP_EXPLICADOS = 50

async function scoreWithModel(file) {
  let response
  try {
    response = await fetch(`${API_URL}/predecir-csv?factores=3&explicar=${TOP_EXPLICADOS}&crm=1`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/csv' },
      body: file,
    })
  } catch {
    throw new Error(`Cartera: no se pudo conectar con el modelo en ${API_URL}. ¿Está corriendo servicio/api.py?`)
  }
  const data = await response.json()
  if (!response.ok) {
    const detail = data.columnas ? `${data.error}: ${data.columnas.join(', ')}` : data.error
    throw new Error(`Cartera: ${detail}`)
  }
  return {
    predictions: data.clientes.map((row) => ({ ID_REGISTRO: row.ID_REGISTRO, PROBABILIDAD: row.probabilidad })),
    crm: data.clientes.every((row) => row.crm) ? data.clientes.map((row) => row.crm) : null,
    model: { resumen: data.resumen, top: data.clientes.slice(0, TOP_EXPLICADOS) },
  }
}

const SEGMENT_STYLE = {
  alta: 'bg-teal-50 text-teal-800',
  media: 'bg-amber-50 text-amber-800',
  baja: 'bg-slate-100 text-slate-600',
}

function ModelPanel({ result, onDownload }) {
  if (!result) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
        Sube la tabla de datos de los clientes en <strong>1. Datos de clientes</strong> (mismas columnas que prueba.csv).
        El modelo calcula la probabilidad de cada cliente y los ordena por prioridad de contacto.
        <span className="mt-2 block text-xs">Servicio del modelo: {API_URL}</span>
      </section>
    )
  }
  const { resumen, top } = result
  const cards = [
    ['Clientes puntuados', numberFormat.format(resumen.clientes)],
    ['Créditos esperados el próximo mes', numberFormat.format(resumen.esperados)],
    ['Prioridad alta (20 % con mayor probabilidad)', numberFormat.format(resumen.segmento_alta)],
    ['Prioridad media / baja', `${numberFormat.format(resumen.segmento_media)} / ${numberFormat.format(resumen.segmento_baja)}`],
  ]
  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-800">Modelo de propensión a nuevo crédito</h2>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">
              Probabilidad de que cada cliente tome un nuevo crédito el próximo mes, calculada por el modelo
              (LightGBM). La lista está ordenada: a quién contactar primero.
            </p>
          </div>
          <button className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800" onClick={onDownload} type="button">
            <ArrowDownToLine aria-hidden="true" size={16} /> Descargar probabilidades (.csv)
          </button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(([label, value]) => (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3" key={label}>
              <p className="text-xs text-slate-500">{label}</p>
              <p className="mt-1 text-xl font-bold text-slate-800">{value}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Probabilidad</th>
              <th className="px-4 py-3">Prioridad</th>
              <th className="px-4 py-3">Por qué (lo que más pesó en su puntaje)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {top.map((row, index) => (
              <tr key={row.ID_REGISTRO}>
                <td className="px-4 py-3 text-slate-400">{index + 1}</td>
                <td className="px-4 py-3 font-semibold text-slate-800">{row.ID_REGISTRO}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-24 rounded-full bg-slate-100">
                      <div className="h-2 rounded-full bg-teal-600" style={{ width: `${row.probabilidad * 100}%` }} />
                    </div>
                    <span className="font-semibold text-slate-700">{(row.probabilidad * 100).toFixed(1)}%</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${SEGMENT_STYLE[row.segmento]}`}>{row.segmento}</span>
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  {row.factores?.length
                    ? row.factores.map((f) => `${f.nombre} ${f.efecto === 'sube' ? '↑' : '↓'}`).join(' · ')
                    : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="px-4 py-3 text-xs text-slate-500">
          Se muestran los {top.length} primeros. La descarga trae a todos los clientes con su probabilidad.
        </p>
      </section>
    </div>
  )
}
const CRM_COLUMNS = [
  'ID_REGISTRO',
  'RUBRO_COMPRA_PRINCIPAL',
  'PCT_COMPRAS_EN_CUOTAS',
  'TASA_ACTUAL_TARJETA_TEA',
  'TASA_OFERTA_PREFERENCIAL',
  'MONTO_PREAPROBADO_SOLES',
  'PLAZO_SUGERIDO_MESES',
  'PRODUCTO_SUGERIDO',
  'CONSULTAS_BURO_ULT15D',
  'PCT_CUOTAS_PAGADAS_ACTUAL',
  'CANAL_PREFERIDO',
  'MEJOR_HORARIO_CONTACTO',
  'SEMAFORO_CAPACIDAD_PAGO',
]
const NUMERIC_CRM_FIELDS = [
  'PCT_COMPRAS_EN_CUOTAS',
  'TASA_ACTUAL_TARJETA_TEA',
  'TASA_OFERTA_PREFERENCIAL',
  'MONTO_PREAPROBADO_SOLES',
  'PLAZO_SUGERIDO_MESES',
  'CONSULTAS_BURO_ULT15D',
  'PCT_CUOTAS_PAGADAS_ACTUAL',
]
const RUBROS = [
  'Equipamiento del Hogar',
  'Educación y Posgrados',
  'Negocio / Emprendimiento',
  'Viajes y Aerolíneas',
  'Salud y Clínicas',
  'Tecnología y Electrónica',
]
const CANALES = ['Llamada', 'WhatsApp', 'App Móvil']
const PRIORIDADES = ['1. Crítica (VIP)', '2. Alta', '3. Media / Digital']
const PRIORITY_COLORS = {
  '1. Crítica (VIP)': '#0F766E',
  '2. Alta': '#D97706',
  '3. Media / Digital': '#64748B',
}
const OBJECTIONS = [
  {
    label: 'No necesito dinero ahora',
    key: 'timing',
  },
  {
    label: 'Otro banco me da menor tasa',
    key: 'rate',
  },
  {
    label: 'No quiero pagar más cuotas',
    key: 'installments',
  },
]
const BASE_CONVERSION_RATE = 0.187

const currency = new Intl.NumberFormat('es-PE', {
  style: 'currency',
  currency: 'PEN',
  maximumFractionDigits: 0,
})
const preciseCurrency = new Intl.NumberFormat('es-PE', {
  style: 'currency',
  currency: 'PEN',
  maximumFractionDigits: 2,
})
const numberFormat = new Intl.NumberFormat('es-PE', {
  maximumFractionDigits: 1,
})

function parseNumeric(value) {
  const raw = String(value ?? '')
    .trim()
    .replace(/%/g, '')
    .replace(/\s/g, '')
  if (!raw) return Number.NaN
  let normalized = raw
  if (raw.includes(',') && raw.includes('.')) {
    normalized = raw.lastIndexOf(',') > raw.lastIndexOf('.')
      ? raw.replace(/\./g, '').replace(',', '.')
      : raw.replace(/,/g, '')
  } else if (raw.includes(',')) {
    normalized = raw.replace(',', '.')
  }
  return Number(normalized)
}

function normalizePercent(value) {
  return value >= 0 && value <= 1 ? value * 100 : value
}

function normalizeHeaders(row) {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [
      key.replace(/^\uFEFF/, '').trim().toUpperCase(),
      typeof value === 'string' ? value.trim() : value,
    ]),
  )
}

function validateUniqueIds(rows, fileLabel) {
  const ids = new Set()
  for (const [index, row] of rows.entries()) {
    const id = String(row.ID_REGISTRO ?? '').trim()
    if (!id) throw new Error(`${fileLabel}: ID_REGISTRO vacío en la fila ${index + 2}.`)
    if (ids.has(id)) throw new Error(`${fileLabel}: ID_REGISTRO duplicado "${id}".`)
    ids.add(id)
    row.ID_REGISTRO = id
  }
}

function classifyPriority(probability) {
  if (probability >= 0.55) return PRIORIDADES[0]
  if (probability >= 0.35) return PRIORIDADES[1]
  return PRIORIDADES[2]
}

function isRedSemaforo(value) {
  const normalized = String(value ?? '').trim().toLowerCase()
  return normalized.includes('rojo') || normalized === 'red'
}

function makeDemoData() {
  const predictions = []
  const crm = []
  for (let index = 1; index <= 50; index += 1) {
    const id = `CP-${String(index).padStart(4, '0')}`
    const red = index % 13 === 0
    const probability = red ? 0.94 : Math.min(0.96, 0.18 + ((index * 37) % 77) / 100)
    const rubro = RUBROS[(index * 7) % RUBROS.length]
    const channel = CANALES[(index * 5) % CANALES.length]
    const amount = 4500 + ((index * 1739) % 26500)
    predictions.push({ ID_REGISTRO: id, PROBABILIDAD: probability })
    crm.push({
      ID_REGISTRO: id,
      RUBRO_COMPRA_PRINCIPAL: rubro,
      PCT_COMPRAS_EN_CUOTAS: 25 + ((index * 11) % 66),
      TASA_ACTUAL_TARJETA_TEA: 58 + ((index * 3) % 34),
      TASA_OFERTA_PREFERENCIAL: 29 + ((index * 7) % 21),
      MONTO_PREAPROBADO_SOLES: amount,
      PLAZO_SUGERIDO_MESES: [12, 18, 24, 36][index % 4],
      PRODUCTO_SUGERIDO: index % 2 === 0 ? 'Préstamo Personal' : 'Compra de Deuda',
      CONSULTAS_BURO_ULT15D: index % 7 === 0 ? 2 : index % 4 === 0 ? 1 : 0,
      PCT_CUOTAS_PAGADAS_ACTUAL: 45 + ((index * 9) % 55),
      CANAL_PREFERIDO: channel,
      MEJOR_HORARIO_CONTACTO: ['09:00–12:00', '12:00–15:00', '17:00–20:00'][index % 3],
      SEMAFORO_CAPACIDAD_PAGO: red ? 'Rojo' : index % 5 === 0 ? 'Ámbar' : 'Verde',
    })
  }
  return { predictions, crm }
}

function formatRate(value) {
  if (value == null) return 's/d'
  return `${numberFormat.format(value)}%`
}

function getScript(client) {
  const offer = formatRate(client.TASA_OFERTA_PREFERENCIAL)
  const channelIntro = client.CANAL_PREFERIDO === 'WhatsApp'
    ? `Hola, ${client.ID_REGISTRO}.`
    : `Buenos días, ${client.ID_REGISTRO}.`
  return `${channelIntro} vimos tu interés en ${client.RUBRO_COMPRA_PRINCIPAL.toLowerCase()} y queremos ofrecerte una alternativa de ${client.PRODUCTO_SUGERIDO.toLowerCase()} con una tasa preferencial de ${offer} TEA y hasta ${currency.format(client.MONTO_PREAPROBADO_SOLES)} preaprobados. Podemos revisar una simulación sin compromiso por ${client.CANAL_PREFERIDO.toLowerCase()}, en el horario que prefieras.`
}

function getObjectionReply(client, objection) {
  if (objection === 'timing') {
    return `Entiendo. No necesitas disponer del dinero hoy: podemos dejar ${client.PRODUCTO_SUGERIDO.toLowerCase()} preaprobado y revisar la oferta cuando te resulte conveniente, sin compromiso.`
  }
  if (objection === 'rate') {
    return `Tiene sentido comparar. Nuestra propuesta parte de ${formatRate(client.TASA_OFERTA_PREFERENCIAL)} TEA; revisemos juntos el costo total y las condiciones para que compares ofertas equivalentes.`
  }
  return `Lo entiendo. Podemos simular ${client.PLAZO_SUGERIDO_MESES} meses y validar una cuota que se ajuste a tu presupuesto; la decisión y el plazo final quedan a tu elección.`
}

function getAgentReply(client, question) {
  const normalizedQuestion = question
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
  let recommendation

  if (normalizedQuestion.includes('hij') || normalizedQuestion.includes('famil')) {
    recommendation = `No asumamos información familiar que no está en la ficha. Pregunta primero qué objetivo quiere financiar y conecta la conversación, solo si corresponde, con ${client.RUBRO_COMPRA_PRINCIPAL.toLowerCase()}.`
  } else if (normalizedQuestion.includes('tasa') || normalizedQuestion.includes('interes')) {
    recommendation = `Compara la tasa preferencial de ${formatRate(client.TASA_OFERTA_PREFERENCIAL)} con el costo total de su alternativa actual y ofrece una simulación transparente, sin prometer aprobación.`
  } else if (normalizedQuestion.includes('deuda') || normalizedQuestion.includes('cuota') || normalizedQuestion.includes('pagar')) {
    recommendation = `Explica ${client.PRODUCTO_SUGERIDO.toLowerCase()} con claridad y valida primero una cuota sostenible; no sugieras ampliar obligaciones si la capacidad de pago no lo permite.`
  } else {
    recommendation = `Abre con una pregunta sobre su objetivo de ${client.RUBRO_COMPRA_PRINCIPAL.toLowerCase()} y presenta la oferta como una opción, no como una urgencia.`
  }

  return `${recommendation} Contexto de ${client.ID_REGISTRO}: hasta ${currency.format(client.MONTO_PREAPROBADO_SOLES)} preaprobados, tasa preferencial CRM de ${formatRate(client.TASA_OFERTA_PREFERENCIAL)} y ${client.CONSULTAS_BURO_ULT15D} consulta(s) al buró en los últimos 15 días.`
}

function KpiCard({ label, value, detail, icon: Icon, tone = 'teal' }) {
  const tones = {
    teal: 'bg-teal-50 text-teal-700',
    blue: 'bg-slate-100 text-slate-700',
    red: 'bg-red-50 text-red-700',
    amber: 'bg-amber-50 text-amber-700',
    green: 'bg-emerald-50 text-emerald-700',
  }
  return (
    <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{label}</p>
        <span className={`rounded-lg p-2 ${tones[tone]}`}>
          <Icon aria-hidden="true" size={18} />
        </span>
      </div>
      <p className="mt-3 break-words text-2xl font-bold tracking-tight text-slate-800">{value}</p>
      <p className="mt-1 text-xs leading-5 text-slate-500">{detail}</p>
    </article>
  )
}

function UploadCard({ label, description, status, error, onChange }) {
  return (
    <label className="flex min-w-0 cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm transition hover:border-teal-300">
      <span className="rounded-lg bg-teal-50 p-2 text-teal-700">
        <FileUp aria-hidden="true" size={19} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-slate-800">{label}</span>
        <span className="block truncate text-xs text-slate-500">{error || status || description}</span>
      </span>
      <input
        accept=".csv,text/csv"
        className="sr-only"
        onChange={onChange}
        type="file"
      />
    </label>
  )
}

function App() {
  const [predictions, setPredictions] = useState(null)
  const [modelResult, setModelResult] = useState(null)
  const [crm, setCrm] = useState(null)
  const [uploadStatus, setUploadStatus] = useState({ predictions: '', crm: '' })
  const [uploadErrors, setUploadErrors] = useState({ predictions: '', crm: '' })
  const [globalError, setGlobalError] = useState('')
  const [capacity, setCapacity] = useState(20)
  const [contactCost, setContactCost] = useState(2.5)
  const [marginPct, setMarginPct] = useState(5.5)
  const [excludeRed, setExcludeRed] = useState(true)
  const [priorityFilter, setPriorityFilter] = useState('')
  const [rubroFilter, setRubroFilter] = useState('')
  const [channelFilter, setChannelFilter] = useState('')
  const [onlyLeakAlerts, setOnlyLeakAlerts] = useState(false)
  const [search, setSearch] = useState('')
  const [activeId, setActiveId] = useState('')
  const [objection, setObjection] = useState('')
  const [copyMessage, setCopyMessage] = useState('')
  const [activeTab, setActiveTab] = useState('model')
  const [offerRate, setOfferRate] = useState(18)
  const [agentQuestion, setAgentQuestion] = useState('')
  const [agentAnswer, setAgentAnswer] = useState('')

  const joinedRows = useMemo(() => {
    if (!predictions || !crm) return []
    const crmById = new Map(crm.map((row) => [row.ID_REGISTRO, row]))
    const predictionMean = predictions.reduce((sum, row) => sum + row.PROBABILIDAD, 0) / predictions.length
    const calibrate = predictionMean > 0.42
    return predictions.flatMap((prediction) => {
      const customer = crmById.get(prediction.ID_REGISTRO)
      if (!customer) return []
      const probability = calibrate
        ? Math.min(0.95, Math.max(0.01, Math.pow(prediction.PROBABILIDAD, 2.2) * 0.65))
        : prediction.PROBABILIDAD
      const expectedGain = probability * customer.MONTO_PREAPROBADO_SOLES * (marginPct / 100)
      const priorityScore = expectedGain * (1 + customer.CONSULTAS_BURO_ULT15D * 0.15)
      return [{
        ...customer,
        PROBABILIDAD_ORIGINAL: prediction.PROBABILIDAD,
        PROBABILIDAD: probability,
        GANANCIA_ESPERADA_SOLES: expectedGain,
        SCORE_PRIORIDAD: priorityScore,
        PRIORIDAD_COMERCIAL: classifyPriority(probability),
        ALERTA_FUGA: customer.CONSULTAS_BURO_ULT15D > 0,
        RIESGO_ETICO: isRedSemaforo(customer.SEMAFORO_CAPACIDAD_PAGO),
      }]
    })
  }, [predictions, crm, marginPct])

  const filteredPool = useMemo(() => joinedRows
    .filter((row) => !excludeRed || !row.RIESGO_ETICO)
    .filter((row) => !priorityFilter || row.PRIORIDAD_COMERCIAL === priorityFilter)
    .filter((row) => !rubroFilter || row.RUBRO_COMPRA_PRINCIPAL === rubroFilter)
    .filter((row) => !channelFilter || row.CANAL_PREFERIDO === channelFilter)
    .filter((row) => !onlyLeakAlerts || row.ALERTA_FUGA)
    .sort((a, b) => b.SCORE_PRIORIDAD - a.SCORE_PRIORIDAD), [
    joinedRows,
    excludeRed,
    priorityFilter,
    rubroFilter,
    channelFilter,
    onlyLeakAlerts,
  ])

  const capacityCount = filteredPool.length
    ? Math.max(1, Math.ceil(filteredPool.length * capacity / 100))
    : 0
  const campaign = useMemo(() => filteredPool.slice(0, capacityCount), [filteredPool, capacityCount])
  const tableRows = campaign.filter((row) => row.ID_REGISTRO.toLowerCase().includes(search.trim().toLowerCase()))
  const activeClient = campaign.find((row) => row.ID_REGISTRO === activeId) || campaign[0] || null
  const redCount = joinedRows.filter((row) => row.RIESGO_ETICO).length
  const meanCalibrated = joinedRows.length
    ? joinedRows.reduce((sum, row) => sum + row.PROBABILIDAD, 0) / joinedRows.length
    : 0
  const ethicalExcludedCount = excludeRed ? redCount : 0
  const ethicalReviewRows = useMemo(() => joinedRows
    .filter((row) => (
      row.PROBABILIDAD > 0.4
      && String(row.SEMAFORO_CAPACIDAD_PAGO ?? '').trim().toLowerCase() === 'rojo'
    ))
    .sort((a, b) => b.PROBABILIDAD - a.PROBABILIDAD), [joinedRows])
  const scoreDistribution = useMemo(() => {
    const bins = Array.from({ length: 10 }, (_, index) => ({
      rango: `${index * 10}–${(index + 1) * 10}%`,
      clientes: 0,
    }))
    for (const row of joinedRows) {
      const binIndex = Math.min(9, Math.floor(row.PROBABILIDAD * 10))
      bins[binIndex].clientes += 1
    }
    return bins
  }, [joinedRows])
  const unmatchedCount = useMemo(() => {
    if (!predictions || !crm) return 0
    const crmIds = new Set(crm.map((row) => row.ID_REGISTRO))
    return predictions.filter((row) => !crmIds.has(row.ID_REGISTRO)).length
  }, [predictions, crm])
  const calibrated = predictions?.length
    ? predictions.reduce((sum, row) => sum + row.PROBABILIDAD, 0) / predictions.length > 0.42
    : false

  const metrics = useMemo(() => {
    const expectedCredits = campaign.reduce((sum, row) => sum + row.PROBABILIDAD, 0)
    const grossModelProfit = campaign.reduce((sum, row) => sum + row.GANANCIA_ESPERADA_SOLES, 0)
    const modelUtility = grossModelProfit - campaign.length * contactCost
    const averagePoolTicket = filteredPool.length
      ? filteredPool.reduce((sum, row) => sum + row.MONTO_PREAPROBADO_SOLES, 0) / filteredPool.length
      : 0
    const baselineCredits = campaign.length * BASE_CONVERSION_RATE
    const baselineUtility = campaign.length * (
      averagePoolTicket * BASE_CONVERSION_RATE * (marginPct / 100) - contactCost
    )
    return {
      expectedCredits,
      deltaCredits: expectedCredits - baselineCredits,
      modelUtility,
      baselineUtility,
      extraGain: modelUtility - baselineUtility,
      averageTicket: campaign.length
        ? campaign.reduce((sum, row) => sum + row.MONTO_PREAPROBADO_SOLES, 0) / campaign.length
        : 0,
    }
  }, [campaign, contactCost, filteredPool, marginPct])

  const rubroData = useMemo(() => {
    const totals = new Map()
    for (const row of campaign) {
      totals.set(
        row.RUBRO_COMPRA_PRINCIPAL,
        (totals.get(row.RUBRO_COMPRA_PRINCIPAL) || 0) + row.GANANCIA_ESPERADA_SOLES,
      )
    }
    return [...totals.entries()]
      .map(([rubro, ganancia]) => ({ rubro, ganancia }))
      .sort((a, b) => b.ganancia - a.ganancia)
  }, [campaign])

  const curveData = useMemo(() => {
    const points = []
    const averageTicket = filteredPool.length
      ? filteredPool.reduce((sum, row) => sum + row.MONTO_PREAPROBADO_SOLES, 0) / filteredPool.length
      : 0
    for (let percentage = 5; percentage <= 100; percentage += 5) {
      const count = filteredPool.length
        ? Math.max(1, Math.ceil(filteredPool.length * percentage / 100))
        : 0
      const modelGain = filteredPool
        .slice(0, count)
        .reduce((sum, row) => sum + row.GANANCIA_ESPERADA_SOLES, 0) - count * contactCost
      const randomGain = count * (
        averageTicket * BASE_CONVERSION_RATE * (marginPct / 100) - contactCost
      )
      points.push({ porcentaje: `${percentage}%`, modelo: modelGain, azar: randomGain })
    }
    return points
  }, [filteredPool, contactCost, marginPct])

  async function handleUpload(event, type) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const fileLabel = type === 'predictions' ? 'Datos de clientes' : 'Base CRM'
    const expectedColumns = type === 'predictions' ? PREDICTION_COLUMNS : CRM_COLUMNS
    setUploadStatus((current) => ({ ...current, [type]: 'Procesando CSV…' }))
    setUploadErrors((current) => ({ ...current, [type]: '' }))
    setGlobalError('')

    try {
      const result = await new Promise((resolve, reject) => {
        Papa.parse(file, {
          header: true,
          skipEmptyLines: 'greedy',
          complete: resolve,
          error: reject,
        })
      })
      if (result.errors.length) {
        throw new Error(`${fileLabel}: ${result.errors[0].message}`)
      }
      const rows = result.data.map(normalizeHeaders)
      const headers = Object.keys(rows[0] || {})
      if (type === 'predictions' && !headers.includes('PROBABILIDAD')) {
        validateUniqueIds(rows, fileLabel)
        setUploadStatus((current) => ({ ...current, predictions: 'Calculando con el modelo…' }))
        const scored = await scoreWithModel(file)
        if (!scored.predictions.length) throw new Error(`${fileLabel}: el archivo no contiene registros.`)
        setPredictions(scored.predictions)
        setModelResult(scored.model)
        setActiveTab('model')
        setUploadStatus((current) => ({ ...current, predictions: `${scored.predictions.length} registros puntuados por el modelo` }))
        if (!crm && scored.crm) {  // sin CRM propio: ficha armada con los datos de la cartera
          setCrm(scored.crm)
          setUploadStatus((current) => ({ ...current, crm: 'Ficha armada desde la cartera' }))
        }
        return
      }
      const missing = expectedColumns.filter((column) => !headers.includes(column))
      if (missing.length) {
        throw new Error(`${fileLabel}: faltan columnas requeridas: ${missing.join(', ')}.`)
      }
      validateUniqueIds(rows, fileLabel)

      if (type === 'predictions') {
        const parsedRows = rows.map((row, index) => {
          let probability = parseNumeric(row.PROBABILIDAD)
          if (!Number.isFinite(probability)) {
            throw new Error(`${fileLabel}: PROBABILIDAD inválida en la fila ${index + 2}.`)
          }
          if (probability > 1 && probability <= 100) probability /= 100
          if (probability < 0 || probability > 1) {
            throw new Error(`${fileLabel}: PROBABILIDAD debe estar entre 0 y 1 (o entre 0 y 100) en la fila ${index + 2}.`)
          }
          return { ID_REGISTRO: row.ID_REGISTRO, PROBABILIDAD: probability }
        })
        if (!parsedRows.length) throw new Error(`${fileLabel}: el archivo no contiene registros.`)
        setPredictions(parsedRows)
        setUploadStatus((current) => ({ ...current, predictions: `${parsedRows.length} registros cargados` }))
      } else {
        const parsedRows = rows.map((row, index) => {
          const parsed = { ...row }
          for (const field of NUMERIC_CRM_FIELDS) {
            const value = parseNumeric(row[field])
            if (!Number.isFinite(value)) {
              throw new Error(`${fileLabel}: ${field} inválido en la fila ${index + 2}.`)
            }
            parsed[field] = value
          }
          parsed.PCT_COMPRAS_EN_CUOTAS = normalizePercent(parsed.PCT_COMPRAS_EN_CUOTAS)
          parsed.PCT_CUOTAS_PAGADAS_ACTUAL = normalizePercent(parsed.PCT_CUOTAS_PAGADAS_ACTUAL)
          if (parsed.MONTO_PREAPROBADO_SOLES < 0 || parsed.PLAZO_SUGERIDO_MESES <= 0) {
            throw new Error(`${fileLabel}: monto o plazo inválido en la fila ${index + 2}.`)
          }
          return parsed
        })
        if (!parsedRows.length) throw new Error(`${fileLabel}: el archivo no contiene registros.`)
        setCrm(parsedRows)
        setUploadStatus((current) => ({ ...current, crm: `${parsedRows.length} registros cargados` }))
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo procesar el archivo CSV.'
      setUploadStatus((current) => ({ ...current, [type]: '' }))
      setUploadErrors((current) => ({ ...current, [type]: message }))
    }
  }

  function loadDemo() {
    const data = makeDemoData()
    setPredictions(data.predictions)
    setCrm(data.crm)
    setUploadStatus({ predictions: '50 registros demo', crm: '50 registros demo' })
    setUploadErrors({ predictions: '', crm: '' })
    setGlobalError('')
    setActiveId('CP-0001')
    setObjection('')
    setOfferRate(18)
    setAgentQuestion('')
    setAgentAnswer('')
    setActiveTab('command')
  }

  function resetMonthlyCut() {
    setPredictions(null)
    setModelResult(null)
    setCrm(null)
    setUploadStatus({ predictions: '', crm: '' })
    setUploadErrors({ predictions: '', crm: '' })
    setGlobalError('')
    setCapacity(20)
    setContactCost(2.5)
    setMarginPct(5.5)
    setExcludeRed(true)
    setPriorityFilter('')
    setRubroFilter('')
    setChannelFilter('')
    setOnlyLeakAlerts(false)
    setSearch('')
    setActiveId('')
    setObjection('')
    setCopyMessage('')
    setOfferRate(18)
    setAgentQuestion('')
    setAgentAnswer('')
    setActiveTab('command')
  }

  function askAgent(event) {
    event.preventDefault()
    if (!activeClient || !agentQuestion.trim()) return
    setAgentAnswer(getAgentReply(activeClient, agentQuestion.trim()))
  }

  function downloadScores() {
    const csv = Papa.unparse(predictions.map((row) => ({ ID_REGISTRO: row.ID_REGISTRO, PROBABILIDAD: row.PROBABILIDAD })))
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    link.download = 'probabilidades_modelo.csv'
    link.click()
    URL.revokeObjectURL(link.href)
  }

  function exportCampaign() {
    if (!tableRows.length) {
      setGlobalError('No hay clientes en la vista actual para exportar.')
      return
    }
    const exportRows = tableRows.map((row) => ({
      ...row,
      PROBABILIDAD: row.PROBABILIDAD.toFixed(4),
      GANANCIA_ESPERADA_SOLES: row.GANANCIA_ESPERADA_SOLES.toFixed(2),
      SCORE_PRIORIDAD: row.SCORE_PRIORIDAD.toFixed(2),
    }))
    const csv = Papa.unparse(exportRows, { quotes: true })
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'creditpulse-campana-filtrada.csv'
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setGlobalError('')
  }

  async function copyScript() {
    if (!activeClient) return
    try {
      await navigator.clipboard.writeText(getScript(activeClient))
      setCopyMessage('Guion copiado al portapapeles.')
    } catch {
      setCopyMessage('No se pudo acceder al portapapeles. Copia el guion manualmente.')
    }
  }

  const hasData = Boolean(predictions && crm)
  const adjustedAcceptance = activeClient
    ? Math.min(
      0.95,
      Math.max(0.01, activeClient.PROBABILIDAD + (activeClient.TASA_OFERTA_PREFERENCIAL - offerRate) * 0.012),
    )
    : 0
  const whatIfSavings = activeClient
    ? activeClient.MONTO_PREAPROBADO_SOLES
      * (activeClient.PCT_COMPRAS_EN_CUOTAS / 100)
      * ((activeClient.TASA_ACTUAL_TARJETA_TEA - offerRate) / 100)
    : 0
  const selectClass = 'w-full appearance-none rounded-full border border-slate-200 bg-white py-2.5 pr-9 pl-4 text-sm text-slate-700 shadow-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100'

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#F4F6F9] text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-5 px-4 py-5 sm:px-6 2xl:flex-row 2xl:items-center 2xl:justify-between 2xl:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="rounded-xl bg-teal-700 p-2.5 text-white shadow-sm">
              <BarChart3 aria-hidden="true" size={22} />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold tracking-tight text-slate-800">CreditPulse AI</h1>
              <p className="text-xs text-slate-500">Inteligencia comercial · Cartera de consumo</p>
            </div>
          </div>
          <div className="grid min-w-0 gap-2 sm:grid-cols-2 lg:w-[min(100%,620px)]">
            <UploadCard
              description="CSV · tabla del mes (como prueba.csv): el modelo calcula la probabilidad"
              error={uploadErrors.predictions}
              label="1. Datos de clientes"
              onChange={(event) => handleUpload(event, 'predictions')}
              status={uploadStatus.predictions}
            />
            <UploadCard
              description="Opcional · si no se sube, la ficha sale de los mismos datos"
              error={uploadErrors.crm}
              label="2. Base CRM (opcional)"
              onChange={(event) => handleUpload(event, 'crm')}
              status={uploadStatus.crm}
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row lg:flex-col xl:flex-row">
            <button
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
              onClick={loadDemo}
              type="button"
            >
              <Sparkles aria-hidden="true" size={17} />
              Cargar Datos Demo (50 clientes)
            </button>
            <button
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
              onClick={resetMonthlyCut}
              type="button"
            >
              <RotateCcw aria-hidden="true" size={16} />
              Reiniciar / Subir Nuevo Corte Mensual
            </button>
          </div>
        </div>
      </header>

      <nav aria-label="Secciones ejecutivas" className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1600px] gap-2 overflow-x-auto px-4 sm:px-6 lg:px-8" role="tablist">
          <button
            aria-controls="panel-model"
            aria-selected={activeTab === 'model'}
            className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${activeTab === 'model' ? 'border-teal-700 text-teal-800' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
            id="tab-model"
            onClick={() => setActiveTab('model')}
            role="tab"
            type="button"
          >
            <Sparkles aria-hidden="true" size={17} />
            Modelo de Propensión
          </button>
          <button
            aria-controls="panel-command"
            aria-selected={activeTab === 'command'}
            className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${activeTab === 'command' ? 'border-teal-700 text-teal-800' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
            id="tab-command"
            onClick={() => setActiveTab('command')}
            role="tab"
            type="button"
          >
            <Gauge aria-hidden="true" size={17} />
            Centro de Comando y Copiloto IA
          </button>
          <button
            aria-controls="panel-audit"
            aria-selected={activeTab === 'audit'}
            className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${activeTab === 'audit' ? 'border-teal-700 text-teal-800' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
            id="tab-audit"
            onClick={() => setActiveTab('audit')}
            role="tab"
            type="button"
          >
            <ShieldCheck aria-hidden="true" size={17} />
            Auditoría de Datos, Escalabilidad y Gobernanza
          </button>
        </div>
      </nav>

      <div className="mx-auto max-w-[1600px] space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {calibrated && (
          <div className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-800">
            <BadgeCheck aria-hidden="true" size={17} />
            Predicciones calibradas desde escala de ranking a probabilidad estimada.
          </div>
        )}
        {unmatchedCount > 0 && (
          <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
            <AlertTriangle aria-hidden="true" size={17} />
            {unmatchedCount} registros de predicciones no tienen coincidencia en la base CRM y no se incluyen.
          </div>
        )}
        {globalError && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700" role="alert">
            <span>{globalError}</span>
            <button aria-label="Cerrar aviso" onClick={() => setGlobalError('')} type="button">
              <X size={17} />
            </button>
          </div>
        )}
        {(uploadErrors.predictions || uploadErrors.crm) && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700" role="alert">
            {uploadErrors.predictions || uploadErrors.crm}
          </div>
        )}

        {activeTab === 'model' ? (
          <div aria-labelledby="tab-model" id="panel-model" role="tabpanel">
            <ModelPanel onDownload={downloadScores} result={modelResult} />
          </div>
        ) : activeTab === 'command' ? (
          <div aria-labelledby="tab-command" className="space-y-5" id="panel-command" role="tabpanel">
        <section aria-label="Controles financieros y filtros" className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex items-center gap-2">
            <Filter aria-hidden="true" className="text-teal-700" size={18} />
            <h2 className="text-sm font-bold text-slate-800">Controles de campaña y segmentación</h2>
          </div>
          <div className="grid gap-5 xl:grid-cols-[1.15fr_0.8fr_0.8fr_1.8fr]">
            <label className="min-w-0">
              <span className="mb-2 flex items-center justify-between gap-3 text-xs font-semibold text-slate-600">
                <span>Capacidad Operativa</span>
                <span className="rounded-full bg-teal-50 px-2.5 py-1 text-teal-800">{capacity}%</span>
              </span>
              <input
                className="h-2 w-full cursor-pointer accent-teal-700"
                max="100"
                min="1"
                onChange={(event) => setCapacity(Number(event.target.value))}
                type="range"
                value={capacity}
              />
              <span className="mt-1 flex justify-between text-[11px] text-slate-400"><span>1%</span><span>100%</span></span>
            </label>
            <label>
              <span className="mb-2 block text-xs font-semibold text-slate-600">Costo por contacto (S/)</span>
              <input
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                min="0"
                onChange={(event) => setContactCost(Math.max(0, Number(event.target.value) || 0))}
                step="0.1"
                type="number"
                value={contactCost}
              />
            </label>
            <label>
              <span className="mb-2 block text-xs font-semibold text-slate-600">Margen neto sobre monto (%)</span>
              <input
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                min="0"
                onChange={(event) => setMarginPct(Math.max(0, Number(event.target.value) || 0))}
                step="0.1"
                type="number"
                value={marginPct}
              />
            </label>
            <label className="flex min-w-0 cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-slate-700">Excluir sobreendeudados</span>
                <span className="block text-xs text-slate-500">Semáforo Rojo · Gobernanza ética</span>
              </span>
              <input
                checked={excludeRed}
                className="peer sr-only"
                onChange={(event) => setExcludeRed(event.target.checked)}
                type="checkbox"
              />
              <span aria-hidden="true" className={`relative h-6 w-11 shrink-0 rounded-full transition ${excludeRed ? 'bg-teal-700' : 'bg-slate-300'} after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition ${excludeRed ? 'after:translate-x-5' : ''}`} />
            </label>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <label className="relative min-w-0">
              <span className="sr-only">Prioridad Comercial</span>
              <select className={selectClass} onChange={(event) => setPriorityFilter(event.target.value)} value={priorityFilter}>
                <option value="">Prioridad Comercial · Todas</option>
                {PRIORIDADES.map((priority) => <option key={priority} value={priority}>{priority}</option>)}
              </select>
              <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-3 right-3 text-slate-400" size={16} />
            </label>
            <label className="relative min-w-0">
              <span className="sr-only">Interés / Rubro de Consumo</span>
              <select className={selectClass} onChange={(event) => setRubroFilter(event.target.value)} value={rubroFilter}>
                <option value="">Interés / Rubro · Todos</option>
                {RUBROS.map((rubro) => <option key={rubro} value={rubro}>{rubro}</option>)}
              </select>
              <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-3 right-3 text-slate-400" size={16} />
            </label>
            <label className="relative min-w-0">
              <span className="sr-only">Canal Preferido</span>
              <select className={selectClass} onChange={(event) => setChannelFilter(event.target.value)} value={channelFilter}>
                <option value="">Canal Preferido · Todos</option>
                {CANALES.map((channel) => <option key={channel} value={channel}>{channel}</option>)}
              </select>
              <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-3 right-3 text-slate-400" size={16} />
            </label>
            <label className={`flex min-w-0 cursor-pointer items-center justify-between gap-3 rounded-full border px-4 py-2.5 text-sm transition ${onlyLeakAlerts ? 'border-red-200 bg-red-50 text-red-800' : 'border-slate-200 bg-white text-slate-600'}`}>
              <span>Solo Alertas de Fuga</span>
              <input
                checked={onlyLeakAlerts}
                className="h-4 w-4 accent-red-600"
                onChange={(event) => setOnlyLeakAlerts(event.target.checked)}
                type="checkbox"
              />
            </label>
          </div>
        </section>

        <section aria-label="Indicadores clave" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
          <KpiCard
            detail={`${filteredPool.length.toLocaleString('es-PE')} elegibles · ${capacity}% de capacidad`}
            icon={Users}
            label="Clientes a Contactar"
            value={campaign.length.toLocaleString('es-PE')}
          />
          <KpiCard
            detail={`${metrics.deltaCredits >= 0 ? '+' : ''}${numberFormat.format(metrics.deltaCredits)} vs. azar (${numberFormat.format(campaign.length * BASE_CONVERSION_RATE)})`}
            icon={BadgeCheck}
            label="Créditos Esperados"
            tone="blue"
            value={numberFormat.format(metrics.expectedCredits)}
          />
          <KpiCard
            detail="Incremento de utilidad frente a llamada aleatoria"
            icon={ArrowUpRight}
            label="Ganancia Extra vs. Azar"
            tone={metrics.extraGain >= 0 ? 'green' : 'red'}
            value={currency.format(metrics.extraGain)}
          />
          <KpiCard
            detail={`Modelo − ${currency.format(campaign.length * contactCost)} de contacto`}
            icon={CircleDollarSign}
            label="Utilidad Neta Campaña"
            value={currency.format(metrics.modelUtility)}
          />
          <KpiCard
            detail="Clientes seleccionados con consultas recientes al buró"
            icon={AlertTriangle}
            label="Alertas de Fuga Activas"
            tone="amber"
            value={campaign.filter((row) => row.ALERTA_FUGA).length.toLocaleString('es-PE')}
          />
          <KpiCard
            detail={excludeRed
              ? `${redCount} excluidos por riesgo ético`
              : `${redCount} con semáforo rojo · exclusión inactiva`}
            icon={HandCoins}
            label="Ticket Preaprobado Promedio"
            tone="blue"
            value={currency.format(metrics.averageTicket)}
          />
        </section>

        <section aria-label="Análisis de campaña" className="grid min-w-0 gap-5 xl:grid-cols-2">
          <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4">
              <h2 className="text-sm font-bold text-slate-800">Ganancia esperada por rubro</h2>
              <p className="mt-1 text-xs text-slate-500">Suma de ganancia esperada en la campaña seleccionada</p>
            </div>
            <div className="h-72 min-w-0">
              {rubroData.length ? (
                <ResponsiveContainer height="100%" width="100%">
                  <BarChart data={rubroData} layout="vertical" margin={{ top: 4, right: 12, bottom: 4, left: 8 }}>
                    <CartesianGrid horizontal={false} stroke="#E2E8F0" />
                    <XAxis tick={{ fill: '#64748B', fontSize: 11 }} type="number" />
                    <YAxis
                      axisLine={false}
                      dataKey="rubro"
                      tick={{ fill: '#475569', fontSize: 11 }}
                      tickLine={false}
                      type="category"
                      width={145}
                    />
                    <Tooltip formatter={(value) => preciseCurrency.format(value)} />
                    <Bar dataKey="ganancia" fill="#0F766E" name="Ganancia esperada" radius={[0, 5, 5, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChart message="Sube los datos de clientes o activa los datos demo para visualizar el análisis." />
              )}
            </div>
          </article>
          <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4">
              <h2 className="text-sm font-bold text-slate-800">Curva de ganancia acumulada</h2>
              <p className="mt-1 text-xs text-slate-500">Utilidad neta del modelo vs. línea base de llamada al azar (18.7%)</p>
            </div>
            <div className="h-72 min-w-0">
              {filteredPool.length ? (
                <ResponsiveContainer height="100%" width="100%">
                  <LineChart data={curveData} margin={{ top: 8, right: 12, bottom: 0, left: 4 }}>
                    <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" />
                    <XAxis dataKey="porcentaje" tick={{ fill: '#64748B', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#64748B', fontSize: 11 }} tickFormatter={(value) => `${Math.round(value / 1000)}k`} />
                    <Tooltip formatter={(value) => preciseCurrency.format(value)} />
                    <Legend />
                    <Line dataKey="modelo" dot={false} name="Utilidad Modelo" stroke="#0F766E" strokeWidth={3} type="monotone" />
                    <Line dataKey="azar" dot={false} name="Utilidad Línea Base Azar" stroke="#94A3B8" strokeDasharray="5 5" strokeWidth={2} type="monotone" />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChart message="Sin clientes elegibles para comparar la utilidad." />
              )}
            </div>
          </article>
        </section>

        <section aria-label="Campaña y copiloto" className="grid min-w-0 gap-5 xl:grid-cols-5">
          <article className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm xl:col-span-3">
            <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div>
                <h2 className="text-sm font-bold text-slate-800">Campaña priorizada</h2>
                <p className="mt-1 text-xs text-slate-500">{tableRows.length} de {campaign.length} clientes · ordenados por score multicriterio</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="relative min-w-0 flex-1 sm:w-48 sm:flex-none">
                  <Search aria-hidden="true" className="absolute top-2.5 left-3 text-slate-400" size={16} />
                  <input
                    className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Buscar ID..."
                    value={search}
                  />
                </label>
                <button
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-teal-700 px-3 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-40"
                  disabled={!campaign.length}
                  onClick={exportCampaign}
                  type="button"
                >
                  <ArrowDownToLine aria-hidden="true" size={15} />
                  Exportar Campaña Filtrada (.csv)
                </button>
              </div>
            </div>
            {campaign.length ? (
              <div className="max-h-[460px] overflow-auto">
                <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                  <thead className="sticky top-0 z-10 bg-slate-50 text-[10px] tracking-wide text-slate-500 uppercase">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Cliente / Prioridad</th>
                      <th className="px-4 py-3 font-semibold">Rubro</th>
                      <th className="px-4 py-3 text-right font-semibold">Prob.</th>
                      <th className="px-4 py-3 text-right font-semibold">Ganancia esp.</th>
                      <th className="px-4 py-3 text-right font-semibold">Preaprobado</th>
                      <th className="px-4 py-3 font-semibold">Canal / Alerta</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tableRows.map((row) => (
                      <tr
                        aria-selected={activeClient?.ID_REGISTRO === row.ID_REGISTRO}
                        className={`cursor-pointer transition hover:bg-teal-50/60 ${activeClient?.ID_REGISTRO === row.ID_REGISTRO ? 'bg-teal-50' : 'bg-white'}`}
                        key={row.ID_REGISTRO}
                        onClick={() => {
                          setActiveId(row.ID_REGISTRO)
                          setObjection('')
                          setCopyMessage('')
                          setOfferRate(18)
                          setAgentQuestion('')
                          setAgentAnswer('')
                        }}
                      >
                        <td className="px-4 py-3">
                          <span className="block font-bold text-slate-800">{row.ID_REGISTRO}</span>
                          <span className="mt-1 inline-flex items-center gap-1 font-medium" style={{ color: PRIORITY_COLORS[row.PRIORIDAD_COMERCIAL] }}>
                            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: PRIORITY_COLORS[row.PRIORIDAD_COMERCIAL] }} />
                            {row.PRIORIDAD_COMERCIAL}
                          </span>
                        </td>
                        <td className="max-w-44 truncate px-4 py-3 text-slate-600" title={row.RUBRO_COMPRA_PRINCIPAL}>{row.RUBRO_COMPRA_PRINCIPAL}</td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-700">{(row.PROBABILIDAD * 100).toFixed(1)}%</td>
                        <td className="px-4 py-3 text-right font-semibold text-teal-800">{preciseCurrency.format(row.GANANCIA_ESPERADA_SOLES)}</td>
                        <td className="px-4 py-3 text-right text-slate-700">{currency.format(row.MONTO_PREAPROBADO_SOLES)}</td>
                        <td className="px-4 py-3">
                          <span className="flex items-center gap-1.5 text-slate-600">
                            {row.CANAL_PREFERIDO === 'WhatsApp' ? <MessageCircle size={13} /> : <Headphones size={13} />}
                            {row.CANAL_PREFERIDO}
                          </span>
                          {row.ALERTA_FUGA && <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-red-600"><AlertTriangle size={11} /> Fuga</span>}
                        </td>
                      </tr>
                    ))}
                    {!tableRows.length && (
                      <tr><td className="px-4 py-10 text-center text-slate-500" colSpan="6">No hay clientes que coincidan con la búsqueda.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-10"><EmptyChart message={hasData ? 'Los filtros actuales no devuelven clientes elegibles.' : 'Sube los dos archivos CSV o carga datos demo para iniciar la campaña.'} /></div>
            )}
          </article>

          <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 xl:col-span-2">
            <div className="mb-4 flex items-center gap-3">
              <div className="rounded-xl bg-teal-50 p-2.5 text-teal-700"><Sparkles aria-hidden="true" size={20} /></div>
              <div>
                <h2 className="text-sm font-bold text-slate-800">Copiloto Comercial IA</h2>
                <p className="text-xs text-slate-500">Recomendación consultiva por cliente</p>
              </div>
            </div>
            {activeClient ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-800">{activeClient.ID_REGISTRO}</span>
                  {activeClient.ALERTA_FUGA ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700">
                      <AlertTriangle aria-hidden="true" size={13} /> Alerta de Fuga
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                      <ShieldCheck aria-hidden="true" size={13} /> Cliente Fidelizado
                    </span>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700"><Sparkles size={14} className="text-teal-700" /> Diagnóstico IA</p>
                  <p className="text-xs leading-5 text-slate-600">
                    {activeClient.ALERTA_FUGA
                      ? `Priorizar contacto: registra ${activeClient.CONSULTAS_BURO_ULT15D} consulta(s) al buró en los últimos 15 días, señal de posible búsqueda de alternativas.`
                      : `Cliente con comportamiento estable y ${numberFormat.format(activeClient.PROBABILIDAD * 100)}% de probabilidad estimada de conversión; una oferta pertinente puede fortalecer la relación.`}
                    {' '}Su interés principal es <strong>{activeClient.RUBRO_COMPRA_PRINCIPAL}</strong>.
                  </p>
                  {activeClient.PCT_COMPRAS_EN_CUOTAS != null && <p className="mt-2 text-xs font-semibold text-teal-800">
                    Ahorro anual potencial: {preciseCurrency.format(
                      activeClient.MONTO_PREAPROBADO_SOLES
                      * (activeClient.PCT_COMPRAS_EN_CUOTAS / 100)
                      * ((activeClient.TASA_ACTUAL_TARJETA_TEA - activeClient.TASA_OFERTA_PREFERENCIAL) / 100),
                    )}
                  </p>}
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-700">Guion Comercial Personalizado</p>
                    <button className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-50" onClick={copyScript} type="button">
                      <Copy aria-hidden="true" size={13} /> Copiar Guion
                    </button>
                  </div>
                  <p className="rounded-lg border border-slate-200 bg-white p-3 text-xs leading-5 text-slate-600">{getScript(activeClient)}</p>
                  {copyMessage && <p aria-live="polite" className="mt-1.5 text-[11px] text-teal-700">{copyMessage}</p>}
                </div>

                <div>
                  <p className="mb-2 text-xs font-bold text-slate-700">Battlecard de Objeciones en Vivo</p>
                  <div className="space-y-2">
                    {OBJECTIONS.map((item) => (
                      <button
                        className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left text-xs transition ${objection === item.key ? 'border-teal-300 bg-teal-50 text-teal-900' : 'border-slate-200 bg-white text-slate-600 hover:border-teal-200 hover:bg-slate-50'}`}
                        key={item.key}
                        onClick={() => setObjection(objection === item.key ? '' : item.key)}
                        type="button"
                      >
                        <span>{item.label}</span>
                        <ChevronDown aria-hidden="true" className={`shrink-0 transition ${objection === item.key ? 'rotate-180' : ''}`} size={14} />
                      </button>
                    ))}
                  </div>
                  {objection && (
                    <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
                      <p className="mb-1 font-bold">Respuesta sugerida</p>
                      {getObjectionReply(activeClient, objection)}
                    </div>
                  )}
                </div>

                <section aria-label="Simulador de oferta" className="rounded-xl border border-teal-200 bg-teal-50/60 p-3.5">
                  <div className="mb-3 flex items-center gap-2">
                    <Gauge aria-hidden="true" className="text-teal-700" size={16} />
                    <h3 className="text-xs font-bold text-slate-800">Simulador What-If de Oferta</h3>
                  </div>
                  <label className="block">
                    <span className="mb-2 flex items-center justify-between gap-2 text-xs font-medium text-slate-600">
                      <span>Tasa Preferencial ofrecida</span>
                      <span className="rounded-full bg-white px-2.5 py-1 font-bold text-teal-800">{offerRate.toFixed(1)}%</span>
                    </span>
                    <input
                      aria-label="Tasa Preferencial ofrecida"
                      className="h-2 w-full cursor-pointer accent-teal-700"
                      max="22"
                      min="10"
                      onChange={(event) => setOfferRate(Number(event.target.value))}
                      step="0.1"
                      type="range"
                      value={offerRate}
                    />
                    <span className="mt-1 flex justify-between text-[10px] text-slate-400"><span>10%</span><span>22%</span></span>
                  </label>
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <div className="rounded-lg bg-white p-3">
                      <p className="text-[10px] font-semibold tracking-wide text-slate-500 uppercase">Ahorro anual estimado</p>
                      <p className="mt-1 text-base font-bold text-teal-800">{activeClient.PCT_COMPRAS_EN_CUOTAS == null ? 'Sin dato' : preciseCurrency.format(whatIfSavings)}</p>
                    </div>
                    <div className="rounded-lg bg-white p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[10px] font-semibold tracking-wide text-slate-500 uppercase">Aceptación ajustada</p>
                        <span className="text-sm font-bold text-slate-800">{(adjustedAcceptance * 100).toFixed(1)}%</span>
                      </div>
                      <div
                        aria-label={`Probabilidad estimada de aceptación: ${(adjustedAcceptance * 100).toFixed(1)}%`}
                        aria-valuemax="100"
                        aria-valuemin="0"
                        aria-valuenow={Math.round(adjustedAcceptance * 100)}
                        className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
                        role="progressbar"
                      >
                        <div className="h-full rounded-full bg-teal-600 transition-all" style={{ width: `${adjustedAcceptance * 100}%` }} />
                      </div>
                    </div>
                  </div>
                  <p className="mt-2 text-[10px] leading-4 text-slate-500">
                    Estimación orientativa: ajusta la probabilidad base en 1.2 puntos por cada punto de mejora en tasa; no sustituye un modelo validado.
                  </p>
                </section>

                <section aria-label="Consulta libre al agente" className="rounded-xl border border-slate-200 p-3.5">
                  <form className="space-y-2" onSubmit={askAgent}>
                    <label className="block text-xs font-bold text-slate-700" htmlFor="agent-question">
                      Preguntar al Agente IA sobre este cliente...
                    </label>
                    <div className="flex gap-2">
                      <input
                        autoComplete="off"
                        className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                        id="agent-question"
                        maxLength="500"
                        onChange={(event) => setAgentQuestion(event.target.value)}
                        placeholder="¿Qué argumento uso si tiene hijos?"
                        value={agentQuestion}
                      />
                      <button
                        aria-label="Enviar consulta al Agente IA"
                        className="inline-flex shrink-0 items-center justify-center rounded-lg bg-teal-700 px-3 text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-40"
                        disabled={!agentQuestion.trim()}
                        type="submit"
                      >
                        <Send aria-hidden="true" size={15} />
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-400">La respuesta se genera localmente con los datos disponibles del cliente.</p>
                  </form>
                  {agentAnswer && (
                    <div aria-live="polite" className="mt-3 rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs leading-5 text-blue-900">
                      <p className="mb-1 flex items-center gap-1.5 font-bold"><Sparkles aria-hidden="true" size={13} /> Sugerencia consultiva</p>
                      {agentAnswer}
                    </div>
                  )}
                </section>
              </div>
            ) : (
              <EmptyChart message="Selecciona un cliente de la tabla para consultar su diagnóstico y guion personalizado." />
            )}
          </article>
        </section>

        <footer className="flex flex-col gap-1 border-t border-slate-200 py-3 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-1.5">
            {excludeRed
              ? <><Check aria-hidden="true" className="text-teal-700" size={13} /> Gobernanza ética activa: sobreendeudados excluidos de la campaña</>
              : <><AlertTriangle aria-hidden="true" className="text-amber-600" size={13} /> Exclusión por riesgo ético desactivada</>}
          </span>
          <span>Tasa base histórica de comparación: 18.7%</span>
        </footer>
          </div>
        ) : (
          <div aria-labelledby="tab-audit" className="space-y-5" id="panel-audit" role="tabpanel">
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-start gap-3">
                <span className="rounded-xl bg-teal-50 p-2.5 text-teal-700"><Database aria-hidden="true" size={21} /></span>
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-slate-800">Auditoría de Datos, Escalabilidad y Gobernanza</h2>
                  <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">
                    Trazabilidad del cruce por ID_REGISTRO, distribución del score y revisión de decisiones de protección ética para el corte cargado.
                  </p>
                </div>
              </div>
            </section>

            <section aria-label="Integridad del cruce dual CSV" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <KpiCard
                detail={hasData ? `${predictions.length} predicciones · ${crm.length} registros CRM` : 'Sube los datos de clientes para calcular el cruce'}
                icon={Database}
                label="Registros Cruzados"
                tone="blue"
                value={hasData ? joinedRows.length.toLocaleString('es-PE') : '—'}
              />
              <KpiCard
                detail={hasData
                  ? `Referencia histórica 18.7% · ${meanCalibrated >= BASE_CONVERSION_RATE ? '+' : ''}${((meanCalibrated - BASE_CONVERSION_RATE) * 100).toFixed(1)} puntos porcentuales`
                  : 'Referencia histórica: 18.7%'}
                icon={Gauge}
                label="Probabilidad Media Calibrada"
                value={hasData ? `${(meanCalibrated * 100).toFixed(1)}%` : '—'}
              />
              <KpiCard
                detail={calibrated
                  ? 'Media de predicciones superior a 42%; escala transformada automáticamente'
                  : hasData ? 'No fue necesario transformar la escala de predicción' : 'Pendiente de cargar predicciones'}
                icon={BadgeCheck}
                label="Calibración Automática"
                tone={calibrated ? 'teal' : 'blue'}
                value={hasData ? calibrated ? 'Aplicada' : 'No necesaria' : 'Pendiente'}
              />
              <KpiCard
                detail={`${redCount} cliente(s) con semáforo Rojo detectado${excludeRed ? '' : ' · exclusión desactivada'}`}
                icon={ShieldAlert}
                label="Excluidos por Riesgo Ético"
                tone={ethicalExcludedCount ? 'red' : 'green'}
                value={hasData ? ethicalExcludedCount.toLocaleString('es-PE') : '—'}
              />
            </section>

            <section className="grid min-w-0 gap-5 xl:grid-cols-2">
              <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 xl:col-span-2">
                <div className="mb-4">
                  <h3 className="text-sm font-bold text-slate-800">Distribución de scores calibrados</h3>
                  <p className="mt-1 text-xs text-slate-500">Cantidad de clientes por rango de probabilidad en el cruce mensual</p>
                </div>
                <div className="h-72 min-w-0">
                  {hasData ? (
                    <ResponsiveContainer height="100%" width="100%">
                      <BarChart data={scoreDistribution} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
                        <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="rango" tick={{ fill: '#64748B', fontSize: 10 }} />
                        <YAxis allowDecimals={false} tick={{ fill: '#64748B', fontSize: 11 }} />
                        <Tooltip formatter={(value) => [`${value} clientes`, 'Frecuencia']} />
                        <Bar dataKey="clientes" fill="#0F766E" name="Clientes" radius={[5, 5, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <EmptyChart message="Sube los datos de clientes o los datos demo para auditar la distribución de scores." />
                  )}
                </div>
              </article>
            </section>

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 p-4 sm:px-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800">
                      <ShieldAlert aria-hidden="true" className="text-red-600" size={17} />
                      Bandeja de Exclusión Ética
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Probabilidad superior a 40% y semáforo de capacidad de pago Rojo. {excludeRed ? 'Estos casos están bloqueados para contacto.' : 'La exclusión está desactivada en los controles de campaña.'}
                    </p>
                  </div>
                  <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
                    {ethicalReviewRows.length} caso(s) de protección
                  </span>
                </div>
              </div>
              {hasData ? (
                <div className="max-h-[440px] overflow-auto">
                  <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                    <thead className="sticky top-0 z-10 bg-slate-50 text-[10px] tracking-wide text-slate-500 uppercase">
                      <tr>
                        <th className="px-4 py-3 font-semibold">ID_REGISTRO</th>
                        <th className="px-4 py-3 font-semibold">Interés / Rubro</th>
                        <th className="px-4 py-3 text-right font-semibold">Prob. calibrada</th>
                        <th className="px-4 py-3 text-right font-semibold">Preaprobado</th>
                        <th className="px-4 py-3 font-semibold">Motivo de protección</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {ethicalReviewRows.map((row) => (
                        <tr key={row.ID_REGISTRO}>
                          <td className="px-4 py-3 font-bold text-slate-800">{row.ID_REGISTRO}</td>
                          <td className="px-4 py-3 text-slate-600">{row.RUBRO_COMPRA_PRINCIPAL}</td>
                          <td className="px-4 py-3 text-right font-semibold text-red-700">{(row.PROBABILIDAD * 100).toFixed(1)}%</td>
                          <td className="px-4 py-3 text-right text-slate-700">{currency.format(row.MONTO_PREAPROBADO_SOLES)}</td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center gap-1.5 text-red-700">
                              <ShieldAlert aria-hidden="true" size={13} />
                              {excludeRed ? 'Bloqueado: riesgo de sobreendeudamiento' : 'Rojo detectado; bloqueo desactivado'}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {!ethicalReviewRows.length && (
                        <tr><td className="px-4 py-8 text-center text-slate-500" colSpan="5">No hay clientes que cumplan ambos criterios de revisión ética.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8"><EmptyChart message="Sube los datos de clientes para revisar casos de alto score con semáforo Rojo." /></div>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  )
}

function EmptyChart({ message }) {
  return (
    <div className="flex h-full min-h-32 flex-col items-center justify-center gap-2 px-4 text-center text-sm text-slate-400">
      <BarChart3 aria-hidden="true" size={25} />
      <p>{message}</p>
    </div>
  )
}

export default App
