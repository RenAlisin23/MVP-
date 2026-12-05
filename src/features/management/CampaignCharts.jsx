import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { tooltipStyle, useTheme } from '../../lib/theme'
import EmptyState from '../../components/EmptyState'
import { preciseCurrency } from '../../lib/format'
import InfoTip from '../../components/InfoTip'
import { HELP } from '../../lib/help'

function ChartCard({ title, subtitle, help, children }) {
  return (
    <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4">
        <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-800">{title} <InfoTip text={help} /></h2>
        <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
      </div>
      <div className="h-72 min-w-0">{children}</div>
    </article>
  )
}

export default function CampaignCharts({ gainByProfile, curve }) {
  const { chart } = useTheme()
  return (
    <section aria-label="Análisis de campaña" className="grid min-w-0 gap-5 xl:grid-cols-2">
      <ChartCard help={HELP.gainByProfile} subtitle="Suma de ganancia esperada de los clientes a contactar" title="Ganancia esperada por perfil">
        {gainByProfile.length ? (
          <ResponsiveContainer height="100%" width="100%">
            <BarChart data={gainByProfile} layout="vertical" margin={{ top: 4, right: 12, bottom: 4, left: 8 }}>
              <CartesianGrid horizontal={false} stroke={chart.grid} />
              <XAxis tick={{ fill: chart.tick, fontSize: 11 }} tickFormatter={(value) => `${Math.round(value / 1000)}k`} type="number" />
              <YAxis axisLine={false} dataKey="grupo" tick={{ fill: chart.label, fontSize: 11 }} tickLine={false} type="category" width={130} />
              <Tooltip {...tooltipStyle(chart)} formatter={(value) => preciseCurrency.format(value)} />
              <Bar dataKey="ganancia" fill={chart.primary} name="Ganancia esperada" radius={[0, 5, 5, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : <EmptyState message="Sin clientes en la campaña." />}
      </ChartCard>
      <ChartCard help={HELP.curve} subtitle="Contactar en el orden del modelo vs. la misma cantidad de clientes al azar" title="Utilidad acumulada según cuántos se contacta">
        {curve.length ? (
          <ResponsiveContainer height="100%" width="100%">
            <LineChart data={curve} margin={{ top: 8, right: 12, bottom: 0, left: 4 }}>
              <CartesianGrid stroke={chart.grid} strokeDasharray="3 3" />
              <XAxis dataKey="porcentaje" tick={{ fill: chart.tick, fontSize: 11 }} />
              <YAxis tick={{ fill: chart.tick, fontSize: 11 }} tickFormatter={(value) => `${Math.round(value / 1000)}k`} />
              <Tooltip {...tooltipStyle(chart)} formatter={(value) => preciseCurrency.format(value)} />
              <Legend wrapperStyle={{ color: chart.label }} />
              <Line dataKey="modelo" dot={false} name="Por orden del modelo" stroke={chart.primary} strokeWidth={3} type="monotone" />
              <Line dataKey="azar" dot={false} name="Al azar" stroke={chart.muted} strokeDasharray="5 5" strokeWidth={2} type="monotone" />
            </LineChart>
          </ResponsiveContainer>
        ) : <EmptyState message="Sin clientes elegibles." />}
      </ChartCard>
    </section>
  )
}
