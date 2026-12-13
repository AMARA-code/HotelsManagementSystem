import type { ReactNode } from 'react'

export default function FilterBar({ children }: { children: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-warm-200 bg-white p-2.5">
      {children}
    </div>
  )
}
