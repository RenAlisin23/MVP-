import { AlertTriangle, ArrowDownToLine, Search } from 'lucide-react'
import EmptyState from '../../components/EmptyState'
import Pagination from '../../components/Pagination'
import { segmentOf } from '../../domain/campaign'
import { channelLabel, resultOf } from '../../domain/contacts'
import { formatMoney, formatPct } from '../../lib/format'
import InfoTip from '../../components/InfoTip'
import { HELP } from '../../lib/help'

function Status({ history }) {
  const last = history?.at(-1)
  if (!last) return <span className="text-slate-400">Por contactar</span>
  const result = resultOf(last.resultado)
  return (
    <>
      <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${result.badge}`}>{result.label}</span>
      <span className="mt-1 block text-[10px] text-slate-400">{channelLabel(last.canal)} · {history.length} contacto{history.length > 1 ? 's' : ''}</span>
    </>
  )
}

function ProbabilityBar({ value }) {
  return (
    <div className="h-1.5 w-16 rounded-full bg-slate-100">
      <div className="h-1.5 rounded-full bg-teal-600" style={{ width: formatPct(value) }} />
    </div>
  )
}

function ClientCard({ row, rank, reasons, history, active, onSelect }) {
  const segment = segmentOf(row.SEGMENTO)
  return (
    <li>
      <button aria-pressed={active} className={`w-full px-4 py-3 text-left transition ${active ? 'bg-teal-50' : 'active:bg-slate-50'}`} onClick={() => onSelect(row.ID_REGISTRO)} type="button">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-800"><span className="mr-1.5 text-xs font-normal text-slate-400">{rank}</span>{row.ID_REGISTRO}</p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${segment.badge}`}>Prioridad {segment.label.toLowerCase()}</span>
              {row.ALERTA_FUGA && <span className="flex items-center gap-1 text-[10px] font-semibold text-red-600"><AlertTriangle size={11} /> Fuga</span>}
            </div>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-lg font-bold text-slate-800 tabular-nums">{formatPct(row.PROBABILIDAD)}</p>
            <p className="text-[11px] text-slate-500 tabular-nums">{formatMoney(row.MONTO_SUGERIDO)}</p>
          </div>
        </div>
        {reasons && <ul className="mt-2 space-y-0.5 text-[11px] leading-4 text-slate-600">{reasons.slice(0, 2).map((reason) => <li key={reason}>· {reason}</li>)}</ul>}
        <div className="mt-2 text-[11px]"><Status history={history} /></div>
      </button>
    </li>
  )
}

export default function CampaignTable({
  rows, total, rank, page, pageCount, onPage, search, onSearch, reasons, history, activeId, onSelect, onExport, onDownloadAll,
}) {
  return (
    <article className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 sm:px-5">
        <div>
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-800">Campaña priorizada <InfoTip text={HELP.campaign} /></h2>
          <p className="mt-1 text-xs text-slate-500">{total.toLocaleString('es-PE')} clientes, del más probable al menos probable</p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:flex-nowrap">
          <label className="relative w-full min-w-0 sm:w-48">
            <Search aria-hidden="true" className="absolute top-2.5 left-3 text-slate-400" size={16} />
            <input
              className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              onChange={(event) => onSearch(event.target.value)}
              placeholder="Buscar cliente..."
              value={search}
            />
          </label>
          <button className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-teal-700 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-40" disabled={!total} onClick={onExport} type="button">
            <ArrowDownToLine aria-hidden="true" size={15} /> Exportar campaña
          </button>
          <button className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50" onClick={onDownloadAll} type="button">
            <ArrowDownToLine aria-hidden="true" size={15} /> Toda la cartera
          </button>
        </div>
      </div>
      {rows.length ? (
        <>
        <ul className="divide-y divide-slate-100 md:hidden">
          {rows.map((row) => (
            <ClientCard active={row.ID_REGISTRO === activeId} history={history.get(row.ID_REGISTRO)} key={row.ID_REGISTRO} onSelect={onSelect} rank={rank.get(row.ID_REGISTRO)} reasons={reasons[row.ID_REGISTRO]} row={row} />
          ))}
        </ul>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[640px] table-fixed border-collapse text-left text-xs">
            <colgroup><col className="w-[30%] lg:w-[24%]" /><col className="w-[18%] lg:w-[15%]" /><col /><col className="w-[22%] lg:w-[18%]" /></colgroup>
            <thead className="bg-slate-50 text-[10px] tracking-wide whitespace-nowrap text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3 font-semibold">Cliente</th>
                <th className="px-4 py-3 font-semibold"><span className="flex items-center gap-1">Probabilidad <InfoTip text={HELP.probability} /></span></th>
                <th className="px-4 py-3 font-semibold"><span className="flex items-center gap-1">Por qué <InfoTip text={HELP.why} /></span></th>
                <th className="px-4 py-3 text-right font-semibold">Oferta y estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => {
                const segment = segmentOf(row.SEGMENTO)
                const active = row.ID_REGISTRO === activeId
                const adjusted = row.PROBABILIDAD !== row.PROB_MODELO
                return (
                  <tr aria-selected={active} className={`cursor-pointer align-top transition hover:bg-slate-50 ${active ? 'bg-teal-50 shadow-[inset_3px_0_0_var(--color-teal-600)] hover:bg-teal-50' : ''}`} key={row.ID_REGISTRO} onClick={() => onSelect(row.ID_REGISTRO)}>
                    <td className="px-4 py-3">
                      <span className="flex items-baseline gap-2 font-bold text-slate-800"><span className="w-5 shrink-0 text-[11px] font-normal text-slate-400 tabular-nums">{rank.get(row.ID_REGISTRO)}</span>{row.ID_REGISTRO}</span>
                      <span className="mt-1 ml-7 flex flex-wrap items-center gap-1.5">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${segment.badge}`}>Prioridad {segment.label.toLowerCase()}</span>
                        {row.ALERTA_FUGA && <span className="flex items-center gap-1 text-[10px] font-semibold whitespace-nowrap text-red-600"><AlertTriangle size={11} /> Fuga</span>}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="block font-semibold text-slate-800 tabular-nums">{formatPct(row.PROBABILIDAD)}</span>
                      <div className="mt-1.5"><ProbabilityBar value={row.PROBABILIDAD} /></div>
                      {adjusted && <span className="mt-1 block text-[10px] text-slate-400">Modelo: {formatPct(row.PROB_MODELO)}</span>}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {reasons[row.ID_REGISTRO]
                        ? <ul className="space-y-0.5">{reasons[row.ID_REGISTRO].map((reason) => <li className="truncate" key={reason} title={reason}>{reason}</li>)}</ul>
                        : <span className="text-slate-300">…</span>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="block font-semibold text-slate-800 tabular-nums">{formatMoney(row.MONTO_SUGERIDO)}</span>
                      <span className="mt-1 block"><Status history={history.get(row.ID_REGISTRO)} /></span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        </>
      ) : (
        <div className="p-10"><EmptyState message={total ? 'Ningún cliente coincide con la búsqueda.' : 'Los filtros actuales no dejan clientes en la campaña.'} /></div>
      )}
      <Pagination onChange={onPage} page={page} pageCount={pageCount} />
    </article>
  )
}
