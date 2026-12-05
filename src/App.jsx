import { useMemo, useState } from 'react'
import { BarChart3, Briefcase, FileUp, Gauge, Moon, RotateCcw, ShieldCheck, Sun } from 'lucide-react'
import EmptyState from './components/EmptyState'
import { DEFAULT_SETTINGS } from './config'
import { enrichClients } from './domain/campaign'
import CampaignTab from './features/campaign/CampaignTab'
import GovernanceTab from './features/governance/GovernanceTab'
import ManagementTab from './features/management/ManagementTab'
import { useCampaign } from './hooks/useCampaign'
import { useContacts } from './hooks/useContacts'
import { integerFormat } from './lib/format'
import { scorePortfolio } from './services/modelApi'
import { useTheme } from './lib/theme'

const TABS = [
  { key: 'campaign', label: 'Campaña', icon: Gauge },
  { key: 'management', label: 'Resumen gerencial', icon: Briefcase },
  { key: 'governance', label: 'Cartera y gobernanza', icon: ShieldCheck },
]

export default function App() {
  const [portfolio, setPortfolio] = useState(null)  // { corte, summary, clients }
  const [status, setStatus] = useState({ loading: false, error: '' })
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [activeTab, setActiveTab] = useState('campaign')

  const contacts = useContacts()
  const { theme, toggle } = useTheme()
  const rows = useMemo(
    () => (portfolio ? enrichClients(portfolio.clients, settings.marginPct, contacts.history) : []),
    [portfolio, settings.marginPct, contacts.history],
  )
  const campaign = useCampaign(rows, settings)
  const updateSettings = (patch) => setSettings((current) => ({ ...current, ...patch }))

  async function handleUpload(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setStatus({ loading: true, error: '' })
    try {
      setPortfolio(await scorePortfolio(file))
      setStatus({ loading: false, error: '' })
    } catch (error) {
      setStatus({ loading: false, error: error.message })
    }
  }

  const uploadText = status.loading
    ? 'Evaluando clientes…'
    : portfolio ? `${integerFormat.format(portfolio.summary.clientes)} clientes evaluados` : 'CSV con los datos del mes'

  return (
    <main className="min-h-screen overflow-x-hidden bg-[var(--page)] text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-4 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-teal-700 p-2.5 text-white shadow-sm"><BarChart3 aria-hidden="true" size={22} /></div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-800">CreditPulse AI</h1>
              <p className="text-xs text-slate-500">A quién ofrecer un nuevo crédito de consumo este mes</p>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
              onClick={toggle}
              title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
              type="button"
            >
              {theme === 'dark' ? <Sun aria-hidden="true" size={17} /> : <Moon aria-hidden="true" size={17} />}
            </button>
            <label className={`flex min-w-72 cursor-pointer items-center gap-3 rounded-xl border bg-white px-4 py-3 shadow-sm transition hover:border-teal-300 ${status.loading ? 'pointer-events-none opacity-60' : 'border-slate-200'}`}>
              <span className="rounded-lg bg-teal-50 p-2 text-teal-700"><FileUp aria-hidden="true" size={19} /></span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-slate-800">Cargar clientes del mes</span>
                <span className="block truncate text-xs text-slate-500">{uploadText}</span>
              </span>
              <input accept=".csv,text/csv" className="sr-only" disabled={status.loading} onChange={handleUpload} type="file" />
            </label>
            {portfolio && (
              <button
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                onClick={() => { setPortfolio(null); setSettings(DEFAULT_SETTINGS) }}
                type="button"
              >
                <RotateCcw aria-hidden="true" size={16} /> Nuevo mes
              </button>
            )}
          </div>
        </div>
      </header>

      <nav aria-label="Secciones" className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1600px] gap-2 overflow-x-auto px-4 sm:px-6 lg:px-8" role="tablist">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              aria-selected={activeTab === key}
              className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${activeTab === key ? 'border-teal-700 text-teal-800' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
              key={key}
              onClick={() => setActiveTab(key)}
              role="tab"
              type="button"
            >
              <Icon aria-hidden="true" size={17} /> {label}
            </button>
          ))}
        </div>
      </nav>

      <div className="mx-auto max-w-[1600px] space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {status.error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700" role="alert">{status.error}</div>}
        {!portfolio ? (
          <section className="rounded-xl border border-slate-200 bg-white p-10 shadow-sm">
            <EmptyState message={status.loading ? 'Evaluando clientes…' : 'Carga los datos de clientes del mes para ver a quién contactar primero.'} />
          </section>
        ) : activeTab === 'campaign' ? (
          <CampaignTab {...campaign} contacts={contacts} corte={portfolio.corte} key={portfolio.corte} onSettings={updateSettings} rows={rows} settings={settings} />
        ) : activeTab === 'management' ? (
          <ManagementTab {...campaign} onSettings={updateSettings} records={contacts.records} settings={settings} />
        ) : (
          <GovernanceTab key={portfolio.corte} excludeRed={settings.excludeRed} rows={rows} summary={portfolio.summary} />
        )}
      </div>
    </main>
  )
}
