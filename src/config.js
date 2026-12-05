// '/api' lo reenvía Vite al servicio (vite.config.js): el celular solo necesita llegar al puerto de la app
export const API_URL = import.meta.env.VITE_API_URL || '/api'

// Tasa real de nuevo crédito en agosto 2025, último mes con resultado conocido: línea base "llamar al azar"
export const BASE_CONVERSION_RATE = 0.1936

export const MAX_UPLOAD_MB = 60
export const PAGE_SIZE = 25

export const DEFAULT_SETTINGS = {
  capacity: 20,
  contactCost: 2.5,
  marginPct: 5.5,
  excludeRed: true,
  segment: '',
  profile: '',
  product: '',
  onlyLeak: false,
  status: '',
}

export const CONTACT_CHANNELS = [
  { key: 'llamada', label: 'Llamada' },
  { key: 'whatsapp', label: 'WhatsApp' },
  { key: 'sms', label: 'SMS' },
  { key: 'correo', label: 'Correo' },
]

// oddsFactor multiplica las chances (p / (1 − p)) del modelo según la última respuesta del cliente.
// Supuesto comercial inicial: recalibrar con el historial de contactos cuando haya suficientes cierres.
export const CONTACT_RESULTS = [
  { key: 'enviado', label: 'Mensaje enviado', oddsFactor: 1, badge: 'bg-teal-50 text-teal-800', auto: true },
  { key: 'no_contesto', label: 'No contestó', oddsFactor: 0.9, badge: 'bg-slate-100 text-slate-600' },
  { key: 'contesto', label: 'Contestó, lo pensará', oddsFactor: 1.5, badge: 'bg-sky-50 text-sky-800' },
  { key: 'interesado', label: 'Interesado', oddsFactor: 3, badge: 'bg-emerald-50 text-emerald-800' },
  { key: 'no_interesado', label: 'No le interesa', oddsFactor: 0.2, badge: 'bg-red-50 text-red-700' },
  { key: 'cerrado', label: 'Crédito cerrado', oddsFactor: null, badge: 'bg-teal-700 text-white' },
]
