import { useMemo } from 'react'
import { campaignMetrics, campaignSize, filterPool, gainBy, gainByProfileProduct, profitCurve } from '../domain/campaign'

// Campaña del mes: elegibles según filtros, los que caben en la capacidad e indicadores
export function useCampaign(rows, settings) {
  const pool = useMemo(() => filterPool(rows, settings), [rows, settings])
  const campaign = useMemo(() => pool.slice(0, campaignSize(pool, settings.capacity)), [pool, settings.capacity])
  const metrics = useMemo(() => campaignMetrics(campaign, pool, settings), [campaign, pool, settings])
  const curve = useMemo(() => profitCurve(pool, settings), [pool, settings])
  const gainByProfile = useMemo(() => gainBy(campaign, 'PERFIL'), [campaign])
  const gainBlocks = useMemo(() => gainByProfileProduct(campaign), [campaign])
  return { pool, campaign, metrics, curve, gainByProfile, gainBlocks }
}
