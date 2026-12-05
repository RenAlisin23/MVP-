import { API_URL } from '../config'

export async function request(path, options) {
  let response
  try {
    response = await fetch(`${API_URL}${path}`, options)
  } catch {
    throw new Error(`No hay conexión con el servicio (${API_URL}).`)
  }
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.columnas ? `${data.error}: ${data.columnas.join(', ')}` : data.error)
  }
  return data
}
