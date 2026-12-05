import { useMemo, useState } from 'react'
import Papa from 'papaparse'
import { AlertTriangle, ArrowUpRight, BadgeCheck, CircleDollarSign, HandCoins, Users } from 'lucide-react'
import KpiCard from '../../components/KpiCard'
import { PAGE_SIZE } from '../../config'
import { campaignMetrics, campaignSize, filterPool, gainBy, profitCurve } from '../../domain/campaign'
import { useReasons } from '../../hooks/useReasons'
import { currency, downloadCsv, integerFormat, numberFormat } from '../../lib/format'
import CampaignCharts from './CampaignCharts'
import CampaignControls from './CampaignControls'
import CampaignTable from './CampaignTable'
import ClientAdvisor from './ClientAdvisor'

const EXPORT_COLUMNS = [
  'ID_REGISTRO', 'PROBABILIDAD', 'SEGMENTO', 'PERFIL', 'PRODUCTO_SUGERIDO', 'MONTO_SUGERIDO', 'PLAZO_SUGERIDO_MESES',
  'TASA_OFERTA', 'GANANCIA_ESPERADA', 'SEMAFORO', 'ALERTA_FUGA',
]

export default function CampaignTab({ rows, corte, settings, onSettings }) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [activeId, setActiveId] = useState('')

  const pool = useMemo(() => filterPool(rows, settings), [rows, settings])
  const campaign = useMemo(() => pool.slice(0, campaignSize(pool, settings.capacity)), [pool, settings.capacity])
  const rank = useMemo(() => new Map(campaign.map((row, i) => [row.ID_REGISTRO, i + 1])), [campaign])
  const metrics = useMemo(() => campaignMetrics(campaign, pool, settings), [campaign, pool, settings])
  const curve = useMemo(() => profitCurve(pool, settings), [pool, settings])
  const gainByProfile = useMemo(() => gainBy(campaign, 'PERFIL'), [campaign])

  const term = search.trim().toLowerCase()
  const matches = useMemo(() => (term ? campaign.filter((row) => row.ID_REGISTRO.toLowerCase().includes(term)) : campaign), [campaign, term])
  const pageCount = Math.ceil(matches.length / PAGE_SIZE)
  const currentPage = Math.min(page, Math.max(0, pageCount - 1))
  const visible = matches.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE)
  const activeClient = campaign.find((row) => row.ID_REGISTRO === activeId) || visible[0] || null

  const reasonIds = activeClient && !visible.includes(activeClient) ? [...visible, activeClient] : visible
  const reasons = useReasons(corte, reasonIds.map((row) => row.ID_REGISTRO))

  function changeSettings(patch) {
    onSettings(patch)
    setPage(0)
  }

  function exportCampaign() {
    const data = campaign.map((row) => Object.fromEntries(EXPORT_COLUMNS.map((column) => [column, row[column]])))
    downloadCsv(Papa.unparse(data), 'campana-priorizada.csv')
  }

  function downloadAll() {
    downloadCsv(Papa.unparse(rows.map((row) => ({ ID_REGISTRO: row.ID_REGISTRO, PROBABILIDAD: row.PROBABILIDAD }))), 'probabilidades-cartera.csv')
  }

  return (
    <div className="space-y-5">
      <CampaignControls onChange={changeSettings} settings={settings} />

      <section aria-label="Indicadores de campaña" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <KpiCard detail={`de ${integerFormat.format(pool.length)} elegibles`} icon={Users} label="Clientes a contactar" value={integerFormat.format(campaign.length)} />
        <KpiCard detail={`${numberFormat.format(metrics.baselineCredits)} si se llamara al azar`} icon={BadgeCheck} label="Créditos esperados" tone="slate" value={numberFormat.format(metrics.expectedCredits)} />
        <KpiCard detail="Frente a llamar al azar" icon={ArrowUpRight} label="Ganancia extra" tone={metrics.extraGain >= 0 ? 'green' : 'red'} value={currency.format(metrics.extraGain)} />
        <KpiCard detail={`Ya descontados ${currency.format(campaign.length * settings.contactCost)} de contacto`} icon={CircleDollarSign} label="Utilidad neta" value={currency.format(metrics.modelUtility)} />
        <KpiCard detail="En la campaña" icon={AlertTriangle} label="Riesgo de fuga" tone="amber" value={integerFormat.format(metrics.leakAlerts)} />
        <KpiCard detail="Promedio en la campaña" icon={HandCoins} label="Monto sugerido" tone="slate" value={currency.format(metrics.averageTicket)} />
      </section>

      <CampaignCharts curve={curve} gainByProfile={gainByProfile} />

      <section aria-label="Campaña y asesor" className="grid min-w-0 gap-5 xl:grid-cols-5">
        <CampaignTable
          activeId={activeClient?.ID_REGISTRO}
          onDownloadAll={downloadAll}
          onExport={exportCampaign}
          onPage={setPage}
          onSearch={(value) => { setSearch(value); setPage(0) }}
          onSelect={setActiveId}
          page={currentPage}
          pageCount={pageCount}
          rank={rank}
          reasons={reasons}
          rows={visible}
          search={search}
          total={campaign.length}
        />
        <ClientAdvisor client={activeClient} key={activeClient?.ID_REGISTRO ?? 'vacio'} reasons={activeClient ? reasons[activeClient.ID_REGISTRO] : null} />
      </section>
    </div>
  )
}
