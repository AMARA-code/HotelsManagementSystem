'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import ErrorState from '@/components/shared/ErrorState'
import { useMonthlyRevenue } from '@/lib/hooks/useDashboard'

type ChartTooltipProps = {
  active?: boolean
  payload?: Array<{ name?: string; value?: number | string; color?: string }>
  label?: string
}

const CustomTooltip = ({ active, payload, label }: ChartTooltipProps) => {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-warm-200 bg-white p-3 shadow-lg">
      <p className="mb-1.5 text-xs font-semibold text-warm-900">{label}</p>
      {payload.map((entry, index) => (
        <p key={index} className="text-xs text-warm-700">
          {entry.name}: {entry.name === 'Revenue' ? `PKR ${Number(entry.value).toLocaleString()}` : entry.value}
        </p>
      ))}
    </div>
  )
}

export default function RevenueChart() {
  const [year, setYear] = useState(new Date().getFullYear())
  const { data, years, loading, error } = useMonthlyRevenue(year)

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="dashboard-card overflow-hidden rounded-xl"
      aria-labelledby="revenue-overview-title"
    >
      <header className="flex items-center justify-between gap-3 border-b border-warm-200 px-4 py-3">
        <div>
          <h2 id="revenue-overview-title" className="text-sm font-semibold text-warm-900">Revenue overview</h2>
          <p className="mt-0.5 text-xs text-warm-600">Collected revenue and bookings by month</p>
        </div>
        <label className="flex items-center gap-2 text-xs font-medium text-warm-700">
          <span className="sr-only">Revenue year</span>
          <select
            value={year}
            onChange={(event) => setYear(Number(event.target.value))}
            className="rounded-md border border-warm-300 bg-white px-2 py-1.5 text-xs text-warm-900"
          >
            {[...new Set([year, ...years])].sort((a, b) => b - a).map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </label>
      </header>

      <div className="p-3">
        {error ? (
          <ErrorState message={error} />
        ) : loading ? (
          <div className="h-[210px] animate-pulse rounded-lg bg-warm-100" />
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={data} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="dashboardRevenueFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563eb" stopOpacity={0.18} />
                  <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee9e1" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: '#78716c', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis
                yAxisId="revenue"
                tick={{ fill: '#78716c', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(value) => value >= 1000000 ? `${(value / 1000000).toFixed(1)}M` : `${Math.round(value / 1000)}K`}
              />
              <YAxis yAxisId="bookings" orientation="right" tick={{ fill: '#78716c', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
              <Area
                yAxisId="revenue"
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke="#2563eb"
                strokeWidth={2}
                fill="url(#dashboardRevenueFill)"
                activeDot={{ r: 4 }}
              />
              <Area
                yAxisId="bookings"
                type="monotone"
                dataKey="bookings"
                name="Bookings"
                stroke="#c2610c"
                strokeWidth={2}
                fill="none"
                activeDot={{ r: 4 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </motion.section>
  )
}
