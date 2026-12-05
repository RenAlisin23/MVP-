import { useState } from 'react'
import { Gauge } from 'lucide-react'
import { monthlyPayment } from '../../domain/campaign'
import { formatPct, preciseCurrency } from '../../lib/format'
import InfoTip from '../../components/InfoTip'
import { HELP } from '../../lib/help'

const inputClass = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100'

function Field({ label, value, onChange, step = 1 }) {
  return (
    <label>
      <span className="mb-1 block text-xs font-semibold text-slate-600">{label}</span>
      <input className={inputClass} min="0" onChange={(event) => onChange(Math.max(0, Number(event.target.value) || 0))} step={step} type="number" value={value} />
    </label>
  )
}

export default function PaymentSimulator({ defaults }) {
  const [amount, setAmount] = useState(defaults.amount)
  const [months, setMonths] = useState(defaults.months)
  const [rate, setRate] = useState(defaults.rate)
  const [income, setIncome] = useState(defaults.income)
  const payment = monthlyPayment(amount, rate, months)
  const share = income ? payment / income : null

  return (
    <article className="rounded-xl border border-teal-200 bg-teal-50/60 p-4 shadow-sm sm:p-5">
      <h2 className="mb-1 flex items-center gap-2 text-sm font-bold text-slate-800"><Gauge className="text-teal-700" size={17} /> Simulador de cuota <InfoTip align="right" text={HELP.simulator} /></h2>
      <p className="mb-4 text-xs text-slate-500">Para definir montos, plazos y tasas de la oferta. Valores iniciales: promedios de la campaña.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Monto (S/)" onChange={setAmount} step={100} value={amount} />
        <Field label="Plazo (meses)" onChange={setMonths} value={months} />
        <Field label="Tasa efectiva anual (%)" onChange={setRate} step={0.5} value={rate} />
        <Field label="Ingreso mensual del cliente (S/)" onChange={setIncome} step={100} value={income} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-white px-3 py-2">
          <p className="text-[10px] font-semibold tracking-wide text-slate-500 uppercase">Cuota mensual</p>
          <p className="mt-0.5 text-lg font-bold text-slate-800">{preciseCurrency.format(payment)}</p>
        </div>
        <div className="rounded-lg bg-white px-3 py-2">
          <p className="text-[10px] font-semibold tracking-wide text-slate-500 uppercase">Cuota / ingreso</p>
          <p className={`mt-0.5 text-lg font-bold ${share > 0.3 ? 'text-red-700' : 'text-emerald-700'}`}>{share == null ? '—' : formatPct(share)}</p>
        </div>
      </div>
    </article>
  )
}
