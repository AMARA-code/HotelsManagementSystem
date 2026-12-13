'use client'

import { motion } from 'framer-motion'
import {
  AlertTriangle, Clock, CheckCircle2,
  Wrench, TrendingUp, DollarSign
} from 'lucide-react'
import { formatCurrency } from '@/lib/utils/formatters'

interface MaintenanceStatsProps {
  stats: {
    total: number
    open: number
    inProgress: number
    completed: number
    highPriority: number
    totalEstimatedCost: number
    totalActualCost: number
  }
  loading: boolean
}

export default function MaintenanceStats({ stats, loading }: MaintenanceStatsProps) {
  const statCards = [
    {
      label: 'Open Requests',
      value: stats.open,
      sub: `${stats.total} total`,
      icon: AlertTriangle,
    },
    {
      label: 'In Progress',
      value: stats.inProgress,
      sub: 'Active now',
      icon: Clock,
    },
    {
      label: 'Completed',
      value: stats.completed,
      sub: 'Resolved',
      icon: CheckCircle2,
    },
    {
      label: 'High Priority',
      value: stats.highPriority,
      sub: 'Urgent',
      icon: Wrench,
    },
  ]

  return (
    <div className="space-y-2.5 sm:space-y-3 w-full">

      {/* ── 4 Stat Cards — always 2×2, never overflow ─────────────────── */}
      <div className="grid grid-cols-2 gap-2 sm:gap-3 w-full">
        {statCards.map((card, i) => {
          const Icon = card.icon
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, duration: 0.35, ease: 'easeOut' }}
              whileHover={{ y: -2, transition: { duration: 0.15 } }}
              className="relative overflow-hidden rounded-xl sm:rounded-2xl border border-warm-200 bg-white p-3 shadow-card sm:p-4"
            >
              <div className="relative z-10 flex flex-col gap-2 sm:gap-3">
                <div className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-warm-100 sm:h-9 sm:w-9 sm:rounded-xl">
                  <Icon className="h-3.5 w-3.5 text-azure-700 sm:h-4 sm:w-4" />
                </div>

                {loading ? (
                  <div className="h-6 sm:h-8 w-8 sm:w-12 bg-white/70 animate-pulse rounded-lg" />
                ) : (
                  <motion.p
                    className="font-display text-xl font-bold leading-none text-warm-900 sm:text-3xl"
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: i * 0.06 + 0.1, type: 'spring', stiffness: 200 }}
                  >
                    {card.value}
                  </motion.p>
                )}

                <div>
                  <p className="text-[11px] font-semibold leading-tight text-warm-700 sm:text-xs">
                    {card.label}
                  </p>
                  {loading ? (
                    <div className="h-2.5 w-10 bg-white/70 animate-pulse rounded mt-1" />
                  ) : (
                    <p className="mt-0.5 text-[10px] text-warm-500 sm:text-[11px]">
                      {card.sub}
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* ── Cost Summary — always side by side, never stack ───────────── */}
      <div className="grid grid-cols-2 gap-2 sm:gap-3 w-full">
        {/* Estimated Cost */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.26, duration: 0.35, ease: 'easeOut' }}
          className="flex w-full items-center gap-2 overflow-hidden rounded-xl border border-warm-200 bg-white p-2.5 shadow-card sm:gap-3 sm:rounded-2xl sm:p-4"
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-warm-100 sm:h-10 sm:w-10 sm:rounded-xl">
            <TrendingUp className="h-3.5 w-3.5 text-azure-700 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0 flex-1 overflow-hidden">
            <p className="truncate text-[9px] font-medium leading-tight text-warm-600 sm:text-xs">
              Est. Cost
            </p>
            {loading ? (
              <div className="h-4 sm:h-6 w-16 sm:w-24 bg-slate-100 animate-pulse rounded mt-0.5" />
            ) : (
              <p className="truncate font-display text-xs font-bold text-warm-900 sm:text-base">
                {formatCurrency(stats.totalEstimatedCost)}
              </p>
            )}
          </div>
        </motion.div>

        {/* Actual Cost */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.32, duration: 0.35, ease: 'easeOut' }}
          className="flex w-full items-center gap-2 overflow-hidden rounded-xl border border-warm-200 bg-white p-2.5 shadow-card sm:gap-3 sm:rounded-2xl sm:p-4"
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-warm-100 sm:h-10 sm:w-10 sm:rounded-xl">
            <DollarSign className="h-3.5 w-3.5 text-azure-700 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0 flex-1 overflow-hidden">
            <p className="truncate text-[9px] font-medium leading-tight text-warm-600 sm:text-xs">
              Actual Cost
            </p>
            {loading ? (
              <div className="h-4 sm:h-6 w-16 sm:w-24 bg-emerald-100 animate-pulse rounded mt-0.5" />
            ) : (
              <p className="truncate font-display text-xs font-bold text-warm-900 sm:text-base">
                {formatCurrency(stats.totalActualCost)}
              </p>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  )
}