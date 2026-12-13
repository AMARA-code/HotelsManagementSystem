import { cn } from '@/lib/utils/cn'

export type StatusEntity = 'room' | 'booking' | 'payment' | 'invoice' | 'housekeeping' | 'maintenance'

const palettes: Record<StatusEntity, Record<string, string>> = {
  room: {
    available: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    occupied: 'border-sky-200 bg-sky-50 text-sky-700',
    dirty: 'border-amber-200 bg-amber-50 text-amber-800',
    maintenance: 'border-rose-200 bg-rose-50 text-rose-700',
    blocked: 'border-slate-200 bg-slate-100 text-slate-700',
  },
  booking: {
    pending: 'border-slate-200 bg-slate-100 text-slate-700',
    pending_payment: 'border-orange-200 bg-orange-50 text-orange-800',
    pending_approval: 'border-violet-200 bg-violet-50 text-violet-700',
    confirmed: 'border-sky-200 bg-sky-50 text-sky-700',
    checked_in: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    checked_out: 'border-slate-200 bg-slate-100 text-slate-700',
    cancelled: 'border-rose-200 bg-rose-50 text-rose-700',
    no_show: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  payment: {
    pending: 'border-amber-200 bg-amber-50 text-amber-800',
    pending_verification: 'border-violet-200 bg-violet-50 text-violet-700',
    verified: 'border-sky-200 bg-sky-50 text-sky-700',
    completed: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    failed: 'border-rose-200 bg-rose-50 text-rose-700',
    refunded: 'border-slate-200 bg-slate-100 text-slate-700',
  },
  invoice: {
    draft: 'border-slate-200 bg-slate-100 text-slate-700',
    sent: 'border-cyan-200 bg-cyan-50 text-cyan-800',
    partially_paid: 'border-amber-200 bg-amber-50 text-amber-800',
    paid: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    overdue: 'border-rose-200 bg-rose-50 text-rose-700',
    cancelled: 'border-slate-200 bg-slate-100 text-slate-700',
  },
  housekeeping: {
    scheduled: 'border-sky-200 bg-sky-50 text-sky-700',
    in_progress: 'border-violet-200 bg-violet-50 text-violet-700',
    completed: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    skipped: 'border-slate-200 bg-slate-100 text-slate-700',
  },
  maintenance: {
    open: 'border-rose-200 bg-rose-50 text-rose-700',
    in_progress: 'border-amber-200 bg-amber-50 text-amber-800',
    completed: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    cancelled: 'border-slate-200 bg-slate-100 text-slate-700',
  },
}

type StatusBadgeProps = {
  status: string
  entity?: StatusEntity
  label?: string
  className?: string
}

export default function StatusBadge({
  status,
  entity = 'booking',
  label,
  className,
}: StatusBadgeProps) {
  const styles = palettes[entity][status] ?? 'border-warm-200 bg-warm-100 text-warm-700'
  const text = label ?? status.replace(/_/g, ' ')

  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize leading-4',
        styles,
        className
      )}
    >
      {text}
    </span>
  )
}
