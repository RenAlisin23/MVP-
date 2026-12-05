import { BarChart3 } from 'lucide-react'

export default function EmptyState({ message }) {
  return (
    <div className="flex h-full min-h-32 flex-col items-center justify-center gap-2 px-4 text-center text-sm text-slate-400">
      <BarChart3 aria-hidden="true" size={25} />
      <p>{message}</p>
    </div>
  )
}
