import { useMemo, useState } from 'react'
import { AlertTriangle, Database, Gauge, ShieldAlert } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { tooltipStyle, useTheme } from '../../lib/theme'
import EmptyState from '../../components/EmptyState'
import KpiCard from '../../components/KpiCard'
import Pagination from '../../components/Pagination'
import { BASE_CONVERSION_RATE, PAGE_SIZE } from '../../config'
import { probabilityDistribution } from '../../domain/campaign'
import { formatMoney, formatPct, integerFormat, numberFormat } from '../../lib/format'
import InfoTip from '../../components/InfoTip'
import { HELP } from '../../lib/help'

const PROTECTION_THRESHOLD = 0.4

export default function GovernanceTab({ rows, summary, excludeRed }) {
  const { chart } = useTheme()
  const [page, setPage] = useState(0)
  const distribution = useMemo(() => probabilityDistribution(rows), [rows])
  const red = useMemo(() => rows.filter((row) => row.RIESGO_ETICO), [rows])
  const protectedRows = useMemo(() => red.filter((row) => row.PROBABILIDAD > PROTECTION_THRESHOLD), [red])
  const leaks = useMemo(() => rows.filter((row) => row.ALERTA_FUGA).length, [rows])
  const meanProbability = summary.esperados / summary.clientes
  const pageCount = Math.ceil(protectedRows.length / PAGE_SIZE)

  return (
    <div className="space-y-5">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard detail={`Alta ${integerFormat.format(summary.segmento_alta)} · media ${integerFormat.format(summary.segmento_media)} · baja ${integerFormat.format(summary.segmento_baja)}`} help={HELP.evaluated} icon={Database} label="Clientes evaluados" tone="slate" value={integerFormat.format(summary.clientes)} />
        <KpiCard detail={`Probabilidad media ${formatPct(meanProbability)} · tasa real de agosto ${formatPct(BASE_CONVERSION_RATE)}`} help={HELP.monthExpected} icon={Gauge} label="Créditos esperados el próximo mes" value={numberFormat.format(summary.esperados)} />
        <KpiCard detail={excludeRed ? 'Fuera de la campaña' : 'Exclusión desactivada en la campaña'} help={HELP.red} icon={ShieldAlert} label="Capacidad de pago en rojo" tone="red" value={integerFormat.format(red.length)} />
        <KpiCard detail="Menos del 20 % de su deuda con el banco y consumo en 2 o más entidades" help={HELP.leak} icon={AlertTriangle} label="Riesgo de fuga" tone="amber" value={integerFormat.format(leaks)} />
      </section>

      <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-800">Distribución de probabilidades <InfoTip text={HELP.distribution} /></h3>
        <p className="mt-1 mb-4 text-xs text-slate-500">Clientes por rango de probabilidad de tomar un nuevo crédito</p>
        <div className="h-72 min-w-0">
          <ResponsiveContainer height="100%" width="100%">
            <BarChart data={distribution} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
              <CartesianGrid stroke={chart.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="rango" tick={{ fill: chart.tick, fontSize: 10 }} />
              <YAxis allowDecimals={false} tick={{ fill: chart.tick, fontSize: 11 }} />
              <Tooltip {...tooltipStyle(chart)} formatter={(value) => [`${integerFormat.format(value)} clientes`, 'Clientes']} />
              <Bar dataKey="clientes" fill={chart.primary} radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </article>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 p-4 sm:px-5">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800"><ShieldAlert className="text-red-600" size={17} /> Clientes protegidos <InfoTip text={HELP.protected} /></h3>
            <p className="mt-1 text-xs text-slate-500">
              Probabilidad mayor a {formatPct(PROTECTION_THRESHOLD)} pero capacidad de pago en rojo: {excludeRed ? 'no se contactan para no sobreendeudarlos.' : 'la exclusión está desactivada.'}
            </p>
          </div>
          <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">{integerFormat.format(protectedRows.length)} clientes</span>
        </div>
        {protectedRows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="bg-slate-50 text-[10px] tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3 font-semibold">Cliente</th>
                  <th className="px-4 py-3 text-right font-semibold">Probabilidad</th>
                  <th className="px-4 py-3 text-right font-semibold">Ingreso</th>
                  <th className="px-4 py-3 text-right font-semibold">Deuda total</th>
                  <th className="px-4 py-3 font-semibold">Perfil</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {protectedRows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((row) => (
                  <tr key={row.ID_REGISTRO}>
                    <td className="px-4 py-3 font-bold text-slate-800">{row.ID_REGISTRO}</td>
                    <td className="px-4 py-3 text-right font-semibold text-red-700">{formatPct(row.PROBABILIDAD)}</td>
                    <td className="px-4 py-3 text-right text-slate-700">{formatMoney(row.INGRESO)}</td>
                    <td className="px-4 py-3 text-right text-slate-700">{formatMoney(row.DEUDA_TOTAL)}</td>
                    <td className="px-4 py-3 text-slate-600">{row.PERFIL}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="p-8"><EmptyState message="No hay clientes en esta situación." /></div>}
        <Pagination onChange={setPage} page={page} pageCount={pageCount} />
      </section>
    </div>
  )
}
