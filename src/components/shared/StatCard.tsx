'use client'

import { motion } from 'framer-motion'
import type { ComponentType } from 'react'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { cn } from '@/lib/utils/cn'

interface StatCardProps {
  title: string
  value: string
  subtitle?: string
  icon: ComponentType<{ className?: string }>
  iconColor: string
  iconBg: string
  trend?: number | null
  trendLabel?: string
  delay?: number
  accent?: 'azure' | 'gold' | 'emerald' | 'rose' | 'violet'
}

const accentStyles = {
  azure: 'bg-sky-50 text-sky-700',
  gold: 'bg-amber-50 text-amber-800',
  emerald: 'bg-emerald-50 text-emerald-700',
  rose: 'bg-rose-50 text-rose-700',
  violet: 'bg-violet-50 text-violet-700',
}

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconColor,
  iconBg,
  trend,
  trendLabel,
  delay = 0,
  accent = 'azure',
}: StatCardProps) {
  const style = accentStyles[accent]
  const isPositive = (trend ?? 0) >= 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: 'easeOut' }}
      className="dashboard-card min-h-[100px] rounded-xl p-3"
    >
      <div className="flex h-full items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', iconBg, style)}>
            <Icon className={cn('h-4 w-4', iconColor)} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-medium text-warm-600">{title}</p>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: delay + 0.1 }}
              className="mt-0.5 truncate text-lg font-semibold tabular-nums text-warm-900"
            >
              {value}
            </motion.p>
            {subtitle && <p className="truncate text-[10px] text-warm-600">{subtitle}</p>}
          </div>
        </div>
        {trend !== undefined && (
          <motion.span
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: delay + 0.2 }}
            className={cn(
              'mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
              isPositive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
            )}
            aria-label={trend === null
              ? `No previous data ${trendLabel ?? ''}`
              : `${Math.abs(trend)} percent ${isPositive ? 'increase' : 'decrease'} ${trendLabel ?? ''}`}
          >
            {trend === null ? (
              '-'
            ) : (
              <>
                {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                {Math.abs(trend)}%
              </>
            )}
          </motion.span>
        )}
      </div>
    </motion.div>
  )
}