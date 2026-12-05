import { useId, useState } from 'react'
import { HelpCircle } from 'lucide-react'

// "?" que explica qué indica una sección o indicador. Se abre al pasar el mouse, con el teclado o con un toque.
export default function InfoTip({ text, align = 'left' }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <span className="relative inline-flex align-middle normal-case" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        aria-describedby={open ? id : undefined}
        aria-label="¿Qué indica esto?"
        className="rounded-full text-slate-400 transition hover:text-teal-700 focus:text-teal-700 focus:outline-none"
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((value) => !value)}
        onFocus={() => setOpen(true)}
        type="button"
      >
        <HelpCircle aria-hidden="true" size={14} />
      </button>
      {open && (
        <span
          className={`absolute top-6 z-30 w-64 rounded-lg border border-slate-200 bg-white p-3 text-xs leading-5 font-normal tracking-normal text-slate-600 shadow-lg ${align === 'right' ? 'right-0' : 'left-0'}`}
          id={id}
          role="tooltip"
        >
          {text}
        </span>
      )}
    </span>
  )
}
