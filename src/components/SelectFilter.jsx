import { ChevronDown } from 'lucide-react'

export default function SelectFilter({ label, allLabel, value, options, onChange }) {
  return (
    <label className="relative min-w-0">
      <span className="sr-only">{label}</span>
      <select
        className="w-full appearance-none rounded-full border border-slate-200 bg-white py-2.5 pr-9 pl-4 text-sm text-slate-700 shadow-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        <option value="">{allLabel}</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-3 right-3 text-slate-400" size={16} />
    </label>
  )
}
