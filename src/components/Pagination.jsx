import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Pagination({ page, pageCount, onChange }) {
  if (pageCount <= 1) return null
  const button = 'inline-flex items-center rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40'
  return (
    <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-4 py-2.5 text-xs text-slate-500">
      <button aria-label="Página anterior" className={button} disabled={page === 0} onClick={() => onChange(page - 1)} type="button">
        <ChevronLeft size={15} />
      </button>
      <span>Página {page + 1} de {pageCount}</span>
      <button aria-label="Página siguiente" className={button} disabled={page >= pageCount - 1} onClick={() => onChange(page + 1)} type="button">
        <ChevronRight size={15} />
      </button>
    </div>
  )
}
