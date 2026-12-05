import { Filter } from 'lucide-react'
import SelectFilter from '../../components/SelectFilter'
import { PRODUCTS, PROFILES, SEGMENTS } from '../../domain/campaign'
import { STATUS_FILTERS } from '../../domain/contacts'
const asOptions = (values) => values.map((value) => ({ value, label: value }))
import InfoTip from '../../components/InfoTip'
import { HELP } from '../../lib/help'

export default function CampaignControls({ settings, onChange }) {
  return (
    <section aria-label="Controles de campaña" className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex items-center gap-2">
        <Filter aria-hidden="true" className="text-teal-700" size={18} />
        <h2 className="text-sm font-bold text-slate-800">Controles de campaña</h2>
        <InfoTip text={HELP.controls} />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <label className="min-w-0">
          <span className="mb-2 flex items-center justify-between gap-3 text-xs font-semibold text-slate-600">
            <span>Capacidad de contacto</span>
            <span className="rounded-full bg-teal-50 px-2.5 py-1 text-teal-800">{settings.capacity}% de la cartera</span>
          </span>
          <input
            className="h-2 w-full cursor-pointer accent-teal-700"
            max="100"
            min="1"
            onChange={(event) => onChange({ capacity: Number(event.target.value) })}
            type="range"
            value={settings.capacity}
          />
        </label>
        <label className="flex min-w-0 cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
          <span className="min-w-0">
            <span className="block text-xs font-semibold text-slate-700">Excluir capacidad de pago en rojo</span>
            <span className="block text-xs text-slate-500">Calificación, atrasos o cuota mayor al 50 % del ingreso</span>
          </span>
          <input checked={settings.excludeRed} className="peer sr-only" onChange={(event) => onChange({ excludeRed: event.target.checked })} type="checkbox" />
          <span aria-hidden="true" className={`relative h-6 w-11 shrink-0 rounded-full transition ${settings.excludeRed ? 'bg-teal-700' : 'bg-slate-300'} after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition ${settings.excludeRed ? 'after:translate-x-5' : ''}`} />
        </label>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-5">
        <SelectFilter allLabel="Estado · Todos" label="Estado" onChange={(status) => onChange({ status })} options={STATUS_FILTERS} value={settings.status} />
        <SelectFilter allLabel="Prioridad · Todas" label="Prioridad" onChange={(segment) => onChange({ segment })} options={SEGMENTS.map((s) => ({ value: s.key, label: s.label }))} value={settings.segment} />
        <SelectFilter allLabel="Perfil · Todos" label="Perfil" onChange={(profile) => onChange({ profile })} options={asOptions(PROFILES)} value={settings.profile} />
        <SelectFilter allLabel="Producto · Todos" label="Producto sugerido" onChange={(product) => onChange({ product })} options={asOptions(PRODUCTS)} value={settings.product} />
        <label className={`col-span-2 flex min-w-0 cursor-pointer items-center justify-between gap-3 rounded-full border px-4 py-2.5 text-sm sm:col-span-1 transition ${settings.onlyLeak ? 'border-red-200 bg-red-50 text-red-800' : 'border-slate-200 bg-white text-slate-600'}`}>
          <span>Solo riesgo de fuga</span>
          <input checked={settings.onlyLeak} className="h-4 w-4 accent-red-600" onChange={(event) => onChange({ onlyLeak: event.target.checked })} type="checkbox" />
        </label>
      </div>
    </section>
  )
}
