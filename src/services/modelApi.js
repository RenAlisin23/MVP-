import { MAX_UPLOAD_MB } from '../config'
import { request } from './http'

// Tabla de clientes del mes -> probabilidad del modelo + ficha comercial, ordenados de mayor a menor probabilidad
export async function scorePortfolio(file) {
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
    throw new Error(`El archivo supera ${MAX_UPLOAD_MB} MB.`)
  }
  return toPortfolio(await request('/cartera', {
    method: 'POST',
    headers: { 'Content-Type': 'text/csv' },
    body: file,
  }))
}

// Muestra de clientes que el servicio tiene para demostraciones (el jurado entra sin subir archivos)
export async function scoreDemo() {
  return toPortfolio(await request('/demo', { method: 'POST' }))
}

function toPortfolio(data) {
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
