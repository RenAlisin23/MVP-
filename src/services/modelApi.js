import { API_URL, MAX_UPLOAD_MB } from '../config'

async function request(path, options) {
  let response
  try {
    response = await fetch(`${API_URL}${path}`, options)
  } catch {
    throw new Error(`No hay conexión con el servicio del modelo (${API_URL}).`)
  }
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.columnas ? `${data.error}: ${data.columnas.join(', ')}` : data.error)
  }
  return data
}

// Tabla de clientes del mes -> probabilidad del modelo + ficha comercial, ordenados de mayor a menor probabilidad
export async function scorePortfolio(file) {
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
    throw new Error(`El archivo supera ${MAX_UPLOAD_MB} MB.`)
  }
  const data = await request('/cartera', {
    method: 'POST',
    headers: { 'Content-Type': 'text/csv' },
    body: file,
  })
  const clients = data.filas.map((row) => Object.fromEntries(data.columnas.map((column, i) => [column, row[i]])))
  return { corte: data.corte, summary: data.resumen, clients }
}

// Razones del puntaje, solo para los clientes que se están mirando
export async function fetchReasons(corte, ids) {
  const data = await request('/razones', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ corte, ids }),
  })
  return data.razones
}
