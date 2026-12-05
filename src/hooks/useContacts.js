import { useCallback, useEffect, useMemo, useState } from 'react'
import { historyByClient } from '../domain/contacts'
import { listContacts, saveContact, voidContact } from '../services/contactApi'

// Historial de contactos guardado en el servicio. history: solo vigentes (estado y probabilidad);
// fullHistory: también los anulados (para mostrarlos tachados)
export function useContacts() {
  const [records, setRecords] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    listContacts().then(setRecords).catch((e) => setError(e.message))
  }, [])

  const register = useCallback(async (contact) => {
    const saved = await saveContact(contact)
    setRecords((current) => [...current, saved])
    return saved
  }, [])

  const cancel = useCallback(async (id) => {
    const updated = await voidContact(id)
    setRecords((current) => current.map((record) => (record.id === updated.id ? updated : record)))
  }, [])

  const active = useMemo(() => records.filter((record) => !record.anulado), [records])
  const history = useMemo(() => historyByClient(active), [active])
  const fullHistory = useMemo(() => historyByClient(records), [records])
  return { records: active, history, fullHistory, register, cancel, error }
}
