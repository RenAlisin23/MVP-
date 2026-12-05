import { useEffect, useMemo, useState } from 'react'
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
import { scoreDemo, scorePortfolio } from './services/modelApi'
import { useTheme } from './lib/theme'

const TABS = [
  { key: 'campaign', label: 'Campaña', short: 'Campaña', icon: Gauge },
  { key: 'management', label: 'Resumen gerencial', short: 'Resumen', icon: Briefcase },
  { key: 'governance', label: 'Cartera y gobernanza', short: 'Cartera', icon: ShieldCheck },
]

// el QR del jurado abre la app con ?demo y entra directo a la demostración
const DEMO_ON_START = new URLSearchParams(window.location.search).has('demo')
const ghostButton = 'inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50'

export default function App() {
  const [isDemo, setIsDemo] = useState(DEMO_ON_START)
  const [portfolio, setPortfolio] = useState(null)  // { corte, summary, clients }
  const [status, setStatus] = useState({ loading: DEMO_ON_START, error: '' })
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

  async function load(score, demo = false) {
    setStatus({ loading: true, error: '' })
    setIsDemo(demo)
    try {
      setPortfolio(await score())
      setStatus({ loading: false, error: '' })
    } catch (error) {
      setStatus({ loading: false, error: error.message })
    }
  }

  function handleUpload(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) load(() => scorePortfolio(file))
  }

  useEffect(() => {
    if (!DEMO_ON_START) return
    scoreDemo()
      .then((data) => { setPortfolio(data); setStatus({ loading: false, error: '' }) })
      .catch((error) => setStatus({ loading: false, error: error.message }))
  }, [])

  const resetMonth = () => { setPortfolio(null); setIsDemo(false); setSettings(DEFAULT_SETTINGS) }
  const statusText = status.loading
    ? 'Evaluando clientes…'
    : portfolio ? `${integerFormat.format(portfolio.summary.clientes)} clientes evaluados${isDemo ? ' · clientes de ejemplo' : ''}` : 'A quién ofrecer un nuevo crédito de consumo este mes'

  return (
    <main className="min-h-screen overflow-x-hidden bg-[var(--page)] text-slate-800">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="rounded-lg bg-teal-700 p-2 text-white"><BarChart3 aria-hidden="true" size={18} /></div>
            <div className="min-w-0">
              <h1 className="flex items-center gap-2 text-base font-bold tracking-tight whitespace-nowrap text-slate-800 sm:text-lg">
                CreditPulse AI
                {isDemo && <span className="hidden rounded-full bg-amber-50 sm:inline px-2 py-0.5 text-[10px] font-semibold tracking-wide text-amber-800 uppercase">Demo</span>}
              </h1>
              <p className="truncate text-[11px] text-slate-500 sm:text-xs">{statusText}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className={ghostButton}
              onClick={toggle}
              title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
              type="button"
            >
              {theme === 'dark' ? <Sun aria-hidden="true" size={16} /> : <Moon aria-hidden="true" size={16} />}
            </button>
            {portfolio && (
              <button aria-label="Nuevo mes" className={ghostButton} onClick={resetMonth} title="Nuevo mes" type="button">
                <RotateCcw aria-hidden="true" size={16} /> <span className="hidden sm:inline">Nuevo mes</span>
              </button>
            )}
            <label className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-teal-700 px-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 ${status.loading ? 'pointer-events-none opacity-60' : ''}`}>
              <FileUp aria-hidden="true" size={16} />
              <span className="sm:hidden">Cargar</span>
              <span className="hidden sm:inline">Cargar clientes del mes</span>
              <input accept=".csv,text/csv" className="sr-only" disabled={status.loading} onChange={handleUpload} type="file" />
            </label>
          </div>
        </div>
        <nav aria-label="Secciones" className="mx-auto flex max-w-[1600px] gap-1 overflow-x-auto [scrollbar-width:none] px-2 sm:px-4 lg:px-6" role="tablist">
          {TABS.map(({ key, label, short, icon: Icon }) => (
            <button
              aria-selected={activeTab === key}
              className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold transition ${activeTab === key ? 'border-teal-700 text-teal-800' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
              key={key}
              onClick={() => setActiveTab(key)}
              role="tab"
              type="button"
            >
              <Icon aria-hidden="true" size={16} /> <span className="sm:hidden">{short}</span><span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto max-w-[1600px] space-y-4 px-3 py-4 sm:space-y-5 sm:px-6 sm:py-6 lg:px-8">
        {status.error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700" role="alert">{status.error}</div>}
        {!portfolio ? (
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
            <EmptyState message={status.loading ? 'Evaluando clientes…' : 'Carga los datos de clientes del mes para ver a quién contactar primero.'} />
            {!status.loading && (
              <div className="mt-4 text-center">
                <button className="rounded-lg border border-teal-600 px-4 py-2 text-sm font-semibold text-teal-700 hover:bg-teal-50" onClick={() => load(scoreDemo, true)} type="button">
                  Ver demostración con clientes de ejemplo
                </button>
              </div>
            )}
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
