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

export default function CampaignTable({
  rows, total, rank, page, pageCount, onPage, search, onSearch, reasons, history, activeId, onSelect, onExport, onDownloadAll,
}) {
  return (
    <article className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm xl:col-span-3">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-800">Campaña priorizada <InfoTip text={HELP.campaign} /></h2>
          <p className="mt-1 text-xs text-slate-500">{total.toLocaleString('es-PE')} clientes, del más probable al menos probable</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="relative min-w-0 flex-1 sm:w-44 sm:flex-none">
            <Search aria-hidden="true" className="absolute top-2.5 left-3 text-slate-400" size={16} />
            <input
              className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              onChange={(event) => onSearch(event.target.value)}
              placeholder="Buscar cliente..."
              value={search}
            />
          </label>
          <button className="inline-flex items-center gap-2 rounded-lg border border-teal-700 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-40" disabled={!total} onClick={onExport} type="button">
            <ArrowDownToLine aria-hidden="true" size={15} /> Exportar campaña
          </button>
          <button className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50" onClick={onDownloadAll} type="button">
            <ArrowDownToLine aria-hidden="true" size={15} /> Probabilidades de toda la cartera
          </button>
        </div>
      </div>
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead className="bg-slate-50 text-[10px] tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3 font-semibold">#</th>
                <th className="px-4 py-3 font-semibold">Cliente</th>
                <th className="px-4 py-3 font-semibold"><span className="flex items-center gap-1">Probabilidad <InfoTip text={HELP.probability} /></span></th>
                <th className="px-4 py-3 font-semibold"><span className="flex items-center gap-1">Por qué <InfoTip text={HELP.why} /></span></th>
                <th className="px-4 py-3 text-right font-semibold">Monto sugerido</th>
                <th className="px-4 py-3 font-semibold">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => {
                const segment = segmentOf(row.SEGMENTO)
                const active = row.ID_REGISTRO === activeId
                const adjusted = row.PROBABILIDAD !== row.PROB_MODELO
                return (
                  <tr aria-selected={active} className={`cursor-pointer align-top transition hover:bg-teal-50/60 ${active ? 'bg-teal-50' : ''}`} key={row.ID_REGISTRO} onClick={() => onSelect(row.ID_REGISTRO)}>
                    <td className="px-4 py-3 text-slate-400">{rank.get(row.ID_REGISTRO)}</td>
                    <td className="px-4 py-3">
                      <span className="block font-bold text-slate-800">{row.ID_REGISTRO}</span>
                      <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${segment.badge}`}>Prioridad {segment.label.toLowerCase()}</span>
                      {row.ALERTA_FUGA && <span className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-red-600"><AlertTriangle size={11} /> Riesgo de fuga</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 rounded-full bg-slate-100">
                          <div className="h-1.5 rounded-full bg-teal-600" style={{ width: formatPct(row.PROBABILIDAD) }} />
                        </div>
                        <span className="font-semibold text-slate-700">{formatPct(row.PROBABILIDAD)}</span>
                      </div>
                      {adjusted && <span className="mt-1 block text-[10px] text-slate-400">Modelo: {formatPct(row.PROB_MODELO)}</span>}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {reasons[row.ID_REGISTRO]
                        ? <ul className="space-y-0.5">{reasons[row.ID_REGISTRO].map((reason) => <li key={reason}>{reason}</li>)}</ul>
                        : <span className="text-slate-300">…</span>}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">{formatMoney(row.MONTO_SUGERIDO)}</td>
                    <td className="px-4 py-3"><Status history={history.get(row.ID_REGISTRO)} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="p-10"><EmptyState message={total ? 'Ningún cliente coincide con la búsqueda.' : 'Los filtros actuales no dejan clientes en la campaña.'} /></div>
      )}
      <Pagination onChange={onPage} page={page} pageCount={pageCount} />
    </article>
  )
}
