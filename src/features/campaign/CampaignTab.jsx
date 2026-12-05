import { useMemo, useState } from 'react'
import Papa from 'papaparse'
import { AlertTriangle, CheckCircle2, Clock, PhoneCall, Users } from 'lucide-react'
import KpiCard from '../../components/KpiCard'
import { PAGE_SIZE } from '../../config'
import { useReasons } from '../../hooks/useReasons'
import { downloadCsv, integerFormat } from '../../lib/format'
import CampaignControls from './CampaignControls'
import CampaignTable from './CampaignTable'
import ClientAdvisor from './ClientAdvisor'
import { HELP } from '../../lib/help'

const EXPORT_COLUMNS = [
  'ID_REGISTRO', 'PROBABILIDAD', 'PROB_MODELO', 'SEGMENTO', 'PERFIL', 'PRODUCTO_SUGERIDO', 'MONTO_SUGERIDO',
  'PLAZO_SUGERIDO_MESES', 'TASA_OFERTA', 'SEMAFORO', 'ALERTA_FUGA', 'ULTIMO_RESULTADO',
]

const countBy = (rows, status) => rows.filter((row) => row.ESTADO === status).length

export default function CampaignTab({ rows, campaign, pool, corte, settings, onSettings, contacts }) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [activeId, setActiveId] = useState('')
  const selectClient = (id) => {
    setActiveId(id)
    if (!window.matchMedia('(min-width: 1280px)').matches) {
      requestAnimationFrame(() => document.getElementById('ficha-cliente')?.scrollIntoView({ behavior: 'smooth' }))
    }
  }

  const rank = useMemo(() => new Map(campaign.map((row, i) => [row.ID_REGISTRO, i + 1])), [campaign])
  const term = search.trim().toLowerCase()
  const matches = useMemo(() => (term ? campaign.filter((row) => row.ID_REGISTRO.toLowerCase().includes(term)) : campaign), [campaign, term])
  const pageCount = Math.ceil(matches.length / PAGE_SIZE)
  const currentPage = Math.min(page, Math.max(0, pageCount - 1))
  const visible = matches.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE)
  // el cliente atendido sigue en la ficha aunque su respuesta lo mueva de puesto o lo saque de la campaña
  const activeClient = (activeId && rows.find((row) => row.ID_REGISTRO === activeId)) || visible[0] || null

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
    downloadCsv(Papa.unparse(rows.map((row) => ({ ID_REGISTRO: row.ID_REGISTRO, PROBABILIDAD: row.PROB_MODELO }))), 'probabilidades-cartera.csv')
  }

  return (
    <div className="space-y-5">
      <CampaignControls onChange={changeSettings} settings={settings} />

      <section aria-label="Avance de la campaña" className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <KpiCard detail={`de ${integerFormat.format(pool.length)} elegibles`} help={HELP.inCampaign} icon={Users} label="Clientes en campaña" value={integerFormat.format(campaign.length)} />
        <KpiCard detail="Aún sin contactar" help={HELP.pending} icon={Clock} label="Por contactar" tone="slate" value={integerFormat.format(countBy(campaign, 'pendiente'))} />
        <KpiCard detail="Contactados, sin cierre todavía" help={HELP.inProgress} icon={PhoneCall} label="En gestión" tone="amber" value={integerFormat.format(countBy(campaign, 'gestion'))} />
        <KpiCard detail="Registrados por los asesores" help={HELP.closed} icon={CheckCircle2} label="Créditos cerrados" tone="green" value={integerFormat.format(countBy(campaign, 'cerrado'))} />
        <KpiCard detail="En la campaña" help={HELP.leak} icon={AlertTriangle} label="Riesgo de fuga" tone="red" value={integerFormat.format(campaign.filter((row) => row.ALERTA_FUGA).length)} />
      </section>

      {contacts.error && <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800">No se pudo leer el historial de contactos: {contacts.error}</p>}

      <section aria-label="Campaña y asesor" className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px] 2xl:grid-cols-[minmax(0,1fr)_460px]">
        <CampaignTable
          activeId={activeClient?.ID_REGISTRO}
          history={contacts.history}
          onDownloadAll={downloadAll}
          onExport={exportCampaign}
          onPage={setPage}
          onSearch={(value) => { setSearch(value); setPage(0) }}
          onSelect={selectClient}
          page={currentPage}
          pageCount={pageCount}
          rank={rank}
          reasons={reasons}
          rows={visible}
          search={search}
          total={campaign.length}
        />
        <ClientAdvisor
          client={activeClient}
          history={activeClient ? contacts.history.get(activeClient.ID_REGISTRO) : []}
          key={activeClient?.ID_REGISTRO ?? 'vacio'}
          onCancel={contacts.cancel}
          onRegister={(contact) => { setActiveId(contact.cliente); return contacts.register(contact) }}
          reasons={activeClient ? reasons[activeClient.ID_REGISTRO] : null}
        />
      </section>
    </div>
  )
}
