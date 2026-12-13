'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Building2, CalendarCheck, CircleDollarSign, Star } from 'lucide-react'
import DataTable, { type DataTableColumn } from '@/components/shared/DataTable'
import ErrorState from '@/components/shared/ErrorState'
import PageHeader from '@/components/shared/PageHeader'
import { useAdminBranch } from '@/lib/hooks/useAdminBranch'
import { createClient } from '@/lib/supabase/client'
import { formatCurrency } from '@/lib/utils/formatters'

type BranchComparison = {
  hotel_id: number
  hotel_name: string
  revenue: number
  revenueGrowth: number | null
  bookings: number
  occupancy: number
  totalRooms: number
  occupiedRooms: number
  openMaintenance: number
  averageRating: number | null
  collectionRate: number
}

type RevenueMonth = {
  month: string
  [branchKey: string]: string | number
}

type DashboardData = {
  branches: BranchComparison[]
  monthlyRevenue: RevenueMonth[]
  years: number[]
}

type InvoiceRecord = {
  hotel_id: number
  invoice_date: string
  paid_amount: number | string
  total_amount: number | string
  status: string
}

type RoomRecord = { hotel_id: number; status: string }
type ReviewRecord = { hotel_id: number; overall_rating: number | string }

const BRANCH_COLORS = ['#2563eb', '#c2610c', '#059669', '#7c3aed']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function amount(value: number | string | null | undefined) {
  const parsed = Number(value ?? 0)
  return Number.isFinite(parsed) ? parsed : 0
}

function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function startOfMonth(date: Date, offset = 0) {
  return new Date(date.getFullYear(), date.getMonth() + offset, 1)
}

export default function CompareBranchesPage() {
  const { hotels, loading: branchesLoading, error: branchError } = useAdminBranch()
  const [year, setYear] = useState(new Date().getFullYear())
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (branchesLoading || hotels.length === 0) return
    let active = true

    async function loadComparison() {
      setLoading(true)
      setError(null)
      try {
        const supabase = createClient()
        const branchIds = hotels.map((hotel) => hotel.hotel_id)
        const previousStart = startOfMonth(new Date(), -1)

        const invoicesQuery = supabase
          .from('invoices')
          .select('hotel_id, invoice_date, paid_amount, total_amount, status')
          .in('hotel_id', branchIds)
        const roomsQuery = supabase
          .from('rooms')
          .select('hotel_id, status')
          .eq('is_deleted', false)
          .in('hotel_id', branchIds)
        const reviewsQuery = supabase
          .from('reviews')
          .select('hotel_id, overall_rating')
          .eq('is_published', true)
          .in('hotel_id', branchIds)
        const bookingQueries = hotels.map((hotel) =>
          supabase
            .from('bookings')
            .select('booking_id', { count: 'exact', head: true })
            .eq('hotel_id', hotel.hotel_id)
            .eq('is_deleted', false)
        )
        const maintenanceQueries = hotels.map((hotel) =>
          supabase
            .from('maintenance_requests')
            .select('request_id', { count: 'exact', head: true })
            .eq('hotel_id', hotel.hotel_id)
            .eq('is_deleted', false)
            .in('status', ['open', 'in_progress'])
        )
        const [invoiceResult, roomResult, reviewResult, bookingResults, maintenanceResults] = await Promise.all([
          invoicesQuery,
          roomsQuery,
          reviewsQuery,
          Promise.all(bookingQueries),
          Promise.all(maintenanceQueries),
        ])
        const queryError = [
          invoiceResult.error,
          roomResult.error,
          reviewResult.error,
          ...bookingResults.map((result) => result.error),
          ...maintenanceResults.map((result) => result.error),
        ].find(Boolean)
        if (queryError) throw queryError

        const invoiceRows = (invoiceResult.data ?? []) as InvoiceRecord[]
        const roomRows = (roomResult.data ?? []) as RoomRecord[]
        const reviewRows = (reviewResult.data ?? []) as ReviewRecord[]
        const now = new Date()
        const currentMonthKey = monthKey(now)
        const previousMonthKey = monthKey(previousStart)
        const previousRevenueRows = invoiceRows.filter((invoice) =>
          invoice.invoice_date?.slice(0, 7) === previousMonthKey
        )
        const years = [...new Set([
          new Date().getFullYear(),
          ...invoiceRows
            .map((invoice) => new Date(invoice.invoice_date).getFullYear())
            .filter(Number.isFinite),
        ])].sort((a, b) => b - a)

        const branchMetrics = hotels.map((hotel, index): BranchComparison => {
          const branchInvoices = invoiceRows.filter((invoice) => invoice.hotel_id === hotel.hotel_id)
          const validInvoices = branchInvoices.filter((invoice) => !['cancelled', 'draft'].includes(invoice.status))
          const revenue = branchInvoices.reduce((total, invoice) => total + amount(invoice.paid_amount), 0)
          const currentRevenue = branchInvoices
            .filter((invoice) => invoice.invoice_date?.slice(0, 7) === currentMonthKey)
            .reduce((total, invoice) => total + amount(invoice.paid_amount), 0)
          const previousRevenue = previousRevenueRows
            .filter((invoice) => invoice.hotel_id === hotel.hotel_id)
            .reduce((total, invoice) => total + amount(invoice.paid_amount), 0)
          const totalInvoiceAmount = validInvoices.reduce((total, invoice) => total + amount(invoice.total_amount), 0)
          const collected = validInvoices.reduce((total, invoice) => total + amount(invoice.paid_amount), 0)
          const rooms = roomRows.filter((room) => room.hotel_id === hotel.hotel_id)
          const occupiedRooms = rooms.filter((room) => room.status === 'occupied').length
          const ratings = reviewRows
            .filter((review) => review.hotel_id === hotel.hotel_id)
            .map((review) => amount(review.overall_rating))
          const previousDataExists = branchInvoices.some((invoice) =>
            invoice.invoice_date?.slice(0, 7) === previousMonthKey
          )

          return {
            hotel_id: hotel.hotel_id,
            hotel_name: hotel.hotel_name,
            revenue,
            revenueGrowth: previousDataExists && previousRevenue > 0
              ? ((currentRevenue - previousRevenue) / previousRevenue) * 100
              : null,
            bookings: bookingResults[index].count ?? 0,
            occupancy: rooms.length > 0 ? Math.round((occupiedRooms / rooms.length) * 100) : 0,
            totalRooms: rooms.length,
            occupiedRooms,
            openMaintenance: maintenanceResults[index].count ?? 0,
            averageRating: ratings.length
              ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
              : null,
            collectionRate: totalInvoiceAmount > 0 ? (collected / totalInvoiceAmount) * 100 : 0,
          }
        })

        const chartData: RevenueMonth[] = MONTHS.map((month, monthIndex) => {
          const item: RevenueMonth = { month }
          hotels.forEach((hotel) => {
            item[`branch_${hotel.hotel_id}`] = invoiceRows
              .filter((invoice) => {
                const date = new Date(invoice.invoice_date)
                return invoice.hotel_id === hotel.hotel_id &&
                  date.getFullYear() === year &&
                  date.getMonth() === monthIndex
              })
              .reduce((sum, invoice) => sum + amount(invoice.paid_amount), 0)
          })
          return item
        })

        if (active) {
          setData({ branches: branchMetrics, monthlyRevenue: chartData, years })
          if (!years.includes(year)) setYear(years[0] ?? new Date().getFullYear())
        }
      } catch (loadError) {
        console.error('Branch comparison error:', loadError)
        if (active) setError('Branch comparison data could not be loaded.')
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadComparison()
    return () => {
      active = false
    }
  }, [branchesLoading, hotels, year])

  const rankedBranches = useMemo(
    () => [...(data?.branches ?? [])].sort((a, b) => b.revenue - a.revenue),
    [data?.branches]
  )
  const pageLoading = branchesLoading || (hotels.length > 0 && loading)

  const columns: DataTableColumn<BranchComparison>[] = [
    { id: 'rank', header: 'Rank', cell: (branch) => rankedBranches.findIndex((item) => item.hotel_id === branch.hotel_id) + 1 },
    { id: 'branch', header: 'Branch', cell: (branch) => <span className="font-semibold">{branch.hotel_name}</span> },
    { id: 'revenue', header: 'Collected', cell: (branch) => formatCurrency(branch.revenue) },
    { id: 'growth', header: 'MoM growth', cell: (branch) => branch.revenueGrowth === null ? '—' : `${branch.revenueGrowth.toFixed(1)}%` },
    { id: 'bookings', header: 'Bookings', cell: (branch) => branch.bookings.toLocaleString() },
    { id: 'occupancy', header: 'Occupancy', cell: (branch) => `${branch.occupancy}%` },
    { id: 'maintenance', header: 'Open maintenance', cell: (branch) => branch.openMaintenance },
    { id: 'rating', header: 'Avg rating', cell: (branch) => branch.averageRating === null ? '—' : `${branch.averageRating.toFixed(1)}/10` },
    { id: 'collection', header: 'Invoice collection', cell: (branch) => `${branch.collectionRate.toFixed(1)}%` },
  ]

  return (
    <div className="space-y-4">
      <PageHeader
        title="Branch comparison"
        description="Compare performance across all hotel branches."
        eyebrow="Overview"
      />

      {branchError && <ErrorState message={branchError} />}
      {error && <ErrorState message={error} />}

      <div className="grid gap-3 md:grid-cols-3">
        {(data?.branches ?? []).map((branch, index) => (
          <section key={branch.hotel_id} className="dashboard-card rounded-xl p-4">
            <header className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-warm-900">{branch.hotel_name}</h2>
                <p className="mt-1 flex items-center gap-1 text-[11px] text-warm-600">
                  <Building2 className="h-3 w-3" /> {branch.totalRooms} rooms · {branch.occupiedRooms} occupied
                </p>
              </div>
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: BRANCH_COLORS[index % BRANCH_COLORS.length] }} />
            </header>
            <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3">
              <Metric icon={CircleDollarSign} label="Revenue collected" value={formatCurrency(branch.revenue)} />
              <Metric icon={CalendarCheck} label="Month-over-month" value={branch.revenueGrowth === null ? '—' : `${branch.revenueGrowth.toFixed(1)}%`} />
              <Metric icon={CalendarCheck} label="Bookings" value={branch.bookings.toLocaleString()} />
              <Metric icon={Building2} label="Occupancy" value={`${branch.occupancy}%`} />
              <Metric icon={Building2} label="Open maintenance" value={String(branch.openMaintenance)} />
              <Metric icon={Star} label="Average rating" value={branch.averageRating === null ? '—' : `${branch.averageRating.toFixed(1)}/10`} />
              <Metric icon={CircleDollarSign} label="Invoice collection" value={`${branch.collectionRate.toFixed(1)}%`} />
            </div>
          </section>
        ))}
        {pageLoading && hotels.length === 0 && (
          <div className="h-48 animate-pulse rounded-xl bg-warm-100 md:col-span-3" />
        )}
      </div>

      <section className="dashboard-card overflow-hidden rounded-xl">
        <header className="flex items-center justify-between gap-3 border-b border-warm-200 px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-warm-900">Revenue by month</h2>
            <p className="mt-0.5 text-xs text-warm-600">Collected invoice payments by branch</p>
          </div>
          <label className="text-xs font-medium text-warm-700">
            <span className="sr-only">Chart year</span>
            <select
              value={year}
              onChange={(event) => setYear(Number(event.target.value))}
              className="rounded-md border border-warm-300 bg-white px-2 py-1.5"
            >
              {(data?.years ?? [year]).map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
        </header>
        {pageLoading ? (
          <div className="m-4 h-[280px] animate-pulse rounded-lg bg-warm-100" />
        ) : error ? (
          <ErrorState message={error} />
        ) : (
          <div className="p-3">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={data?.monthlyRevenue ?? []} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee9e1" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#78716c', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#78716c', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(value) => formatCurrency(Number(value ?? 0))} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {hotels.map((hotel, index) => (
                  <Bar
                    key={hotel.hotel_id}
                    dataKey={`branch_${hotel.hotel_id}`}
                    name={hotel.label}
                    fill={BRANCH_COLORS[index % BRANCH_COLORS.length]}
                    radius={[3, 3, 0, 0]}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <section className="dashboard-card overflow-hidden rounded-xl">
        <header className="border-b border-warm-200 px-4 py-3">
          <h2 className="text-sm font-semibold text-warm-900">Branch ranking</h2>
          <p className="mt-0.5 text-xs text-warm-600">Ranked by revenue collected</p>
        </header>
        <DataTable
          columns={columns}
          rows={rankedBranches}
          getRowKey={(branch) => branch.hotel_id}
          loading={pageLoading}
          error={error}
          emptyTitle="No branch performance data"
          emptyDescription="Metrics will appear once hotel activity has been recorded."
          minWidth="920px"
        />
      </section>
    </div>
  )
}

function Metric({ icon: Icon, label, value }: {
  icon: typeof CircleDollarSign
  label: string
  value: string
}) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-1 text-[10px] text-warm-600">
        <Icon className="h-3 w-3 shrink-0" />
        <span className="truncate">{label}</span>
      </p>
      <p className="mt-0.5 truncate text-sm font-semibold tabular-nums text-warm-900">{value}</p>
    </div>
  )
}
