import { ResponsiveContainer, Tooltip, Treemap } from 'recharts'
import EmptyState from '../../components/EmptyState'
import InfoTip from '../../components/InfoTip'
import { currency, integerFormat, preciseCurrency } from '../../lib/format'
import { HELP } from '../../lib/help'
import { tooltipStyle, useTheme } from '../../lib/theme'

function Block({ x, y, width, height, name, perfil, size, colors, text }) {
  if (!perfil) return null
  const wide = width > 90 && height > 44
  return (
    <g>
      <rect fill={colors[perfil]} height={height} rx={4} stroke="var(--color-white)" strokeWidth={2} width={width} x={x} y={y} />
      {wide && (
        <>
          <text fill={text} fontSize={12} fontWeight={600} x={x + 8} y={y + 18}>{name}</text>
          <text fill={text} fontSize={11} opacity={0.85} x={x + 8} y={y + 34}>{currency.format(size)}</text>
        </>
      )}
    </g>
  )
}

export default function GainTreemap({ blocks }) {
  const { chart } = useTheme()
  const profiles = [...new Set(blocks.map((block) => block.perfil))]
  const colors = Object.fromEntries(profiles.map((profile, i) => [profile, chart.series[i % chart.series.length]]))

  return (
    <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-800">Dónde está la ganancia <InfoTip text={HELP.treemap} /></h2>
          <p className="mt-1 text-xs text-slate-500">Ganancia esperada de la campaña por perfil de cliente y producto sugerido</p>
        </div>
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600">
          {profiles.map((profile) => (
            <li className="flex items-center gap-1.5" key={profile}><span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: colors[profile] }} />{profile}</li>
          ))}
        </ul>
      </div>
      <div className="h-80 min-w-0">
        {blocks.length ? (
          <ResponsiveContainer height="100%" width="100%">
            <Treemap content={<Block colors={colors} text={chart.onSeries} />} data={blocks} dataKey="size" isAnimationActive={false}>
              <Tooltip
                {...tooltipStyle(chart)}
                formatter={(value, _name, item) => [`${preciseCurrency.format(value)} · ${integerFormat.format(item.payload.clientes)} clientes`, `${item.payload.perfil} · ${item.payload.name}`]}
              />
            </Treemap>
          </ResponsiveContainer>
        ) : <EmptyState message="Sin clientes en la campaña." />}
      </div>
    </article>
  )
}
