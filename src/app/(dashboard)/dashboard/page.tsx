'use client'

import { motion } from 'framer-motion'
import {
  BedDouble,
  CalendarCheck,
  DollarSign,
  LogOut,
  Sparkles,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react'
import StatCard from '@/components/shared/StatCard'
import ErrorState from '@/components/shared/ErrorState'
import RevenueChart from '@/components/dashboard/RevenueChart'
import OccupancyChart from '@/components/dashboard/OccupancyChart'
import TodayArrivals from '@/components/dashboard/TodayArrivals'
import RecentBookings from '@/components/dashboard/RecentBookings'
import DashboardActivityPanels from '@/components/dashboard/DashboardActivityPanels'
import QuickActions from '@/components/dashboard/QuickActions'
import PublicContentFiles from '@/components/dashboard/PublicContentFiles'
import { PagePurposeAvatar } from '@/components/layout/PagePurposeAvatar'
import { useAdminBranch } from '@/lib/hooks/useAdminBranch'
import { useDashboardStats, useDashboardWidgets } from '@/lib/hooks/useDashboard'
import { formatCurrency } from '@/lib/utils/formatters'

export default function DashboardPage() {
  const { selectedBranchName } = useAdminBranch()
  const { stats, loading: statsLoading, error: statsError } = useDashboardStats()
  const { data: widgets, loading: widgetsLoading, error: widgetsError } = useDashboardWidgets()

  const cards = [
    {
      title: 'Revenue collected',
      value: statsLoading ? '...' : formatCurrency(stats?.totalRevenue ?? 0),
      subtitle: 'Paid invoices',
      icon: DollarSign,
      iconColor: 'text-emerald-700',
      iconBg: 'bg-emerald-50',
      trend: stats?.revenueGrowth,
      trendLabel: 'vs last month',
      accent: 'emerald' as const,
    },
    {
      title: 'Total bookings',
      value: statsLoading ? '...' : String(stats?.totalBookings ?? 0),
      subtitle: 'All statuses',
      icon: CalendarCheck,
      iconColor: 'text-sky-700',
      iconBg: 'bg-sky-50',
      trend: stats?.bookingGrowth,
      trendLabel: 'vs last month',
      accent: 'azure' as const,
    },
    {
      title: 'Occupancy',
      value: statsLoading ? '...' : `${stats?.occupancyRate ?? 0}%`,
      subtitle: `${stats?.occupiedRooms ?? 0} / ${stats?.totalRooms ?? 0} rooms`,
      icon: BedDouble,
      iconColor: 'text-violet-700',
      iconBg: 'bg-violet-50',
      accent: 'violet' as const,
    },
    {
      title: 'Available rooms',
      value: statsLoading ? '...' : String(stats?.availableRooms ?? 0),
      subtitle: 'Ready for check-in',
      icon: TrendingUp,
      iconColor: 'text-emerald-700',
      iconBg: 'bg-emerald-50',
      accent: 'emerald' as const,
    },
    {
      title: 'Confirmed bookings',
      value: statsLoading ? '...' : String(stats?.confirmedBookings ?? 0),
      subtitle: 'Awaiting check-in',
      icon: Users,
      iconColor: 'text-sky-700',
      iconBg: 'bg-sky-50',
      accent: 'azure' as const,
    },
    {
      title: 'Checked in',
      value: statsLoading ? '...' : String(stats?.checkedInBookings ?? 0),
      subtitle: 'Current stays',
      icon: LogOut,
      iconColor: 'text-indigo-700',
      iconBg: 'bg-indigo-50',
      accent: 'violet' as const,
    },
    {
      title: 'Housekeeping',
      value: statsLoading ? '...' : String(stats?.pendingHousekeeping ?? 0),
      subtitle: 'Tasks in progress',
      icon: Sparkles,
      iconColor: 'text-amber-700',
      iconBg: 'bg-amber-50',
      accent: 'gold' as const,
    },
    {
      title: 'Maintenance',
      value: statsLoading ? '...' : String(stats?.openMaintenance ?? 0),
      subtitle: 'Open requests',
      icon: Wrench,
      iconColor: 'text-rose-700',
      iconBg: 'bg-rose-50',
      accent: 'rose' as const,
    },
  ]

  return (
    <div className="space-y-4 pb-6">
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between gap-3"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <PagePurposeAvatar variant="dashboard" size={36} className="shrink-0" />
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold text-warm-900">
              Good {getGreeting()}, <span className="text-azure-700">Grand Azure</span>
            </h1>
            <p className="truncate text-xs text-warm-600">
              {selectedBranchName} · {new Date().toLocaleDateString('en-PK', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
          </div>
        </div>
        <div className="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 sm:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          <span className="text-xs font-medium text-emerald-800">Live operations</span>
        </div>
      </motion.header>

      {statsError && <ErrorState message={statsError} />}

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 2xl:grid-cols-8">
        {cards.map((card, index) => (
          <StatCard key={card.title} {...card} delay={index * 0.035} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.7fr)_minmax(320px,1fr)]">
        <RevenueChart />
        <OccupancyChart />
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(320px,1fr)]">
        <TodayArrivals
          data={widgets?.todayArrivals ?? []}
          loading={widgetsLoading}
          error={widgetsError}
        />
        <RecentBookings
          data={widgets?.recentCheckouts ?? []}
          loading={widgetsLoading}
          error={widgetsError}
        />
      </div>

      <DashboardActivityPanels data={widgets} loading={widgetsLoading} error={widgetsError} />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(320px,1.2fr)]">
        <QuickActions />
        <PublicContentFiles />
      </div>
    </div>
  )
}

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Morning'
  if (hour < 17) return 'Afternoon'
  return 'Evening'
}
