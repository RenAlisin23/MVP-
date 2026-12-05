import { useEffect, useState } from 'react'
import { fetchReasons } from '../services/modelApi'

// Pide al servicio las razones de los ids visibles que aún no tiene; guarda todo lo pedido para el corte actual
export function useReasons(corte, ids) {
  const [cache, setCache] = useState({ corte: null, reasons: {} })
  const reasons = cache.corte === corte ? cache.reasons : {}
  const missing = ids.filter((id) => !(id in reasons))
  const missingKey = missing.join(',')

  useEffect(() => {
    if (!corte || !missingKey) return
    let cancelled = false
    fetchReasons(corte, missingKey.split(','))
      .then((received) => {
        if (cancelled) return
        setCache((current) => ({
          corte,
          reasons: { ...(current.corte === corte ? current.reasons : {}), ...received },
        }))
      })
      .catch(() => {})  // sin razones la tabla sigue funcionando; se reintenta al cambiar de página
    return () => { cancelled = true }
  }, [corte, missingKey])

  return reasons
}
