export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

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
}
