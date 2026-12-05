import InfoTip from './InfoTip'

const TONES = {
  teal: 'bg-teal-50 text-teal-700',
  slate: 'bg-slate-100 text-slate-700',
  red: 'bg-red-50 text-red-700',
  amber: 'bg-amber-50 text-amber-700',
  green: 'bg-emerald-50 text-emerald-700',
}

export default function KpiCard({ label, value, detail, help, icon: Icon, tone = 'teal' }) {
  return (
    <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wide text-slate-500 uppercase sm:text-xs">{label}{help && <InfoTip text={help} />}</p>
        <span className={`hidden rounded-lg p-2 sm:inline-flex ${TONES[tone]}`}>
          <Icon aria-hidden="true" size={18} />
        </span>
      </div>
      <p className="mt-2 break-words text-xl font-bold tracking-tight text-slate-800 tabular-nums sm:mt-3 sm:text-2xl">{value}</p>
      {detail && <p className="mt-1 text-[11px] leading-4 text-slate-500 sm:text-xs sm:leading-5">{detail}</p>}
    </article>
  )
}
