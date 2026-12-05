import { MAX_UPLOAD_MB } from '../config'
import { request } from './http'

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

export async function scoreDemo() {
  return toPortfolio(await request('/demo', { method: 'POST' }))
}

function toPortfolio(data) {
  const clients = data.filas.map((row) => Object.fromEntries(data.columnas.map((column, i) => [column, row[i]])))
  return { corte: data.corte, summary: data.resumen, clients }
}

export async function fetchReasons(corte, ids) {
  const data = await request('/razones', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ corte, ids }),
  })
  return data.razones
}
