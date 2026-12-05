import { request } from './http'

export async function listContacts() {
  return (await request('/contactos')).contactos
}

export function saveContact({ cliente, canal, resultado, nota }) {
  return request('/contactos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cliente, canal, resultado, nota }),
  })
}
