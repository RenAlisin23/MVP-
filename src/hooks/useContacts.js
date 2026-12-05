import { useCallback, useEffect, useMemo, useState } from 'react'
import { historyByClient } from '../domain/contacts'
import { listContacts, saveContact } from '../services/contactApi'

// Historial de contactos guardado en el servicio; se carga una vez y se agrega lo que registra el asesor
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

  const history = useMemo(() => historyByClient(records), [records])
  return { records, history, register, error }
}
