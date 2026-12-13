'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAdminBranch } from '@/lib/hooks/useAdminBranch'
import type { BranchId } from '@/components/layout/AdminBranchProvider'
import type { TableReservation } from '@/lib/guest-forms/store'

export interface DashboardStats {
  totalRevenue: number
  totalBookings: number
  occupancyRate: number
  availableRooms: number
  occupiedRooms: number
  dirtyRooms: number
  maintenanceRooms: number
  confirmedBookings: number
  checkedInBookings: number
  totalRooms: number
  todayArrivals: number
  todayDepartures: number
  pendingHousekeeping: number
  openMaintenance: number
  revenueGrowth: number | null
  bookingGrowth: number | null
}

export interface MonthlyRevenue {
  month: string
  revenue: number
  bookings: number
}

export interface HotelOccupancy {
  hotel_id: number
  hotel_name: string
  total_rooms: number
  occupied: number
  available: number
  dirty: number
  maintenance: number
  occupancy_rate: number
}

export interface DashboardBooking {
  booking_id: number
  confirmation_no: string
  guest_id: number
  guest_name: string
  vip_status: string
  hotel_name: string
  check_in_date: string
  check_out_date: string
  total_nights: number
  total_amount: number
  booking_status: string
  room_number?: string | null
  room_type?: string
  adults?: number
  children?: number
  channel_name?: string
}

export interface DashboardInvoice {
  invoice_id: number
  invoice_no: string
  invoice_date: string
  hotel_name: string
  guest_name: string
  total_amount: number
  paid_amount: number
  balance_due: number
  status: string
}

export interface InvoiceSummary {
  totalAmount: number
  paidAmount: number
  pendingAmount: number
  overdueAmount: number
  collectionRate: number
}

export interface AttentionItem {
  id: string
  title: string
  detail: string
  status: string
  entity: 'room' | 'maintenance'
  priority: string
  priorityRank: number
  createdAt: string
}

export interface GuestSummary {
  guest_id: number
  name: string
  vip_status: string
  loyalty_tier: string
  bookings: number
}

export interface DashboardWidgets {
  upcomingStays: DashboardBooking[]
  todayArrivals: DashboardBooking[]
  todayDepartures: DashboardBooking[]
  recentBookings: DashboardBooking[]
  recentCheckouts: DashboardBooking[]
  invoices: DashboardInvoice[]
  invoiceSummary: InvoiceSummary
  attention: AttentionItem[]
  guests: GuestSummary[]
  tableRequests: TableReservation[]
  tableRequestError: string | null
}

type Related<T> = T | T[] | null | undefined

type BookingRow = {
  booking_id: number
  confirmation_no: string
  guest_id: number
  check_in_date: string
  check_out_date: string
  total_nights: number
  total_amount: number | string
  adults?: number
  children?: number
  booking_status: string
  booking_rooms?: Array<{
    rooms: Related<{ room_number: string }>
    room_types: Related<{ type_name: string }>
  }> | null
  channels: Related<{ channel_name: string }>
  guests: Related<{ first_name: string; last_name: string; vip_status: string }>
  hotels: Related<{ hotel_name: string }>
}

type InvoiceRow = {
  invoice_id: number
  invoice_no: string
  invoice_date: string
  hotel_id: number
  guest_id: number
  booking_id: number
  total_amount: number | string
  paid_amount: number | string
  balance_due: number | string
  status: string
  bookings: Related<{ check_out_date: string }>
  guests: Related<{ first_name: string; last_name: string }>
  hotels: Related<{ hotel_name: string }>
}

type GuestActivityRow = {
  guest_id: number
  guests: Related<{ first_name: string; last_name: string; vip_status: string }>
}

function relatedOne<T>(value: Related<T>): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

function asAmount(value: number | string | null | undefined) {
  const amount = Number(value ?? 0)
  return Number.isFinite(amount) ? amount : 0
}

function localDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addDays(date: Date, amount: number) {
  const next = new Date(date)
  next.setDate(next.getDate() + amount)
  return next
}

function applyHotelFilter<Query extends { eq: (column: string, value: number) => Query }>(
  query: Query,
  hotelId: number | null
) {
  return hotelId === null ? query : query.eq('hotel_id', hotelId)
}

function mapBooking(row: BookingRow): DashboardBooking {
  const guest = relatedOne(row.guests)
  const hotel = relatedOne(row.hotels)
  const bookingRoom = row.booking_rooms?.[0]
  const room = relatedOne(bookingRoom?.rooms)
  const roomType = relatedOne(bookingRoom?.room_types)
  return {
    booking_id: row.booking_id,
    confirmation_no: row.confirmation_no,
    guest_id: row.guest_id,
    guest_name: [guest?.first_name, guest?.last_name].filter(Boolean).join(' ') || 'Guest',
    vip_status: guest?.vip_status ?? 'none',
    hotel_name: hotel?.hotel_name ?? 'Hotel',
    check_in_date: row.check_in_date,
    check_out_date: row.check_out_date,
    total_nights: Number(row.total_nights) || 0,
    total_amount: asAmount(row.total_amount),
    booking_status: row.booking_status,
    room_number: room?.room_number ?? null,
    room_type: roomType?.type_name ?? '',
    adults: Number(row.adults) || 0,
    children: Number(row.children) || 0,
    channel_name: relatedOne(row.channels)?.channel_name ?? '',
  }
}

function invoiceStatus(row: InvoiceRow, checkOutDate: string | null, today: string) {
  const balance = asAmount(row.balance_due)
  const paid = asAmount(row.paid_amount)
  if (balance <= 0 && paid > 0) return 'paid'
  if (balance > 0 && checkOutDate && checkOutDate < today) return 'overdue'
  if (balance > 0 && paid > 0) return 'partially_paid'
  if (balance > 0) return 'sent'
  return row.status || 'draft'
}

function useBranchKey() {
  const branch = useAdminBranch()
  return {
    ...branch,
    branchKey: branch.selectedBranchId,
    hotelId: branch.selectedHotelId,
  }
}

export function useDashboardStats() {
  const { branchKey, hotelId, loading: branchLoading, error: branchError } = useBranchKey()
  const [result, setResult] = useState<{
    branchKey: BranchId
    stats: DashboardStats | null
    error: string | null
  } | null>(null)

  useEffect(() => {
    if (branchKey === null) return
    const selectedBranch = branchKey
    let active = true

    async function fetchStats() {
      try {
        const supabase = createClient()
        const today = localDate(new Date())
        const now = new Date()
        const currentStart = new Date(now.getFullYear(), now.getMonth(), 1)
        const nextStart = new Date(now.getFullYear(), now.getMonth() + 1, 1)
        const previousStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
        const dateBounds = {
          currentStart: currentStart.toISOString(),
          nextStart: nextStart.toISOString(),
          previousStart: previousStart.toISOString(),
        }

        const invoicesQuery = supabase
          .from('invoices')
          .select('paid_amount, invoice_date')
        const totalBookingsQuery = supabase
          .from('bookings')
          .select('booking_id', { count: 'exact', head: true })
          .eq('is_deleted', false)
        const confirmedQuery = supabase
          .from('bookings')
          .select('booking_id', { count: 'exact', head: true })
          .eq('is_deleted', false)
          .eq('booking_status', 'confirmed')
        const checkedInQuery = supabase
          .from('bookings')
          .select('booking_id', { count: 'exact', head: true })
          .eq('is_deleted', false)
          .eq('booking_status', 'checked_in')
        const arrivalsQuery = supabase
          .from('bookings')
          .select('booking_id', { count: 'exact', head: true })
          .eq('is_deleted', false)
          .eq('booking_status', 'confirmed')
          .eq('check_in_date', today)
        const departuresQuery = supabase
          .from('bookings')
          .select('booking_id', { count: 'exact', head: true })
          .eq('is_deleted', false)
          .eq('booking_status', 'checked_in')
          .eq('check_out_date', today)
        const currentBookingsQuery = supabase
          .from('bookings')
          .select('booking_id', { count: 'exact', head: true })
          .eq('is_deleted', false)
          .gte('created_at', dateBounds.currentStart)
          .lt('created_at', dateBounds.nextStart)
        const previousBookingsQuery = supabase
          .from('bookings')
          .select('booking_id', { count: 'exact', head: true })
          .eq('is_deleted', false)
          .gte('created_at', dateBounds.previousStart)
          .lt('created_at', dateBounds.currentStart)
        const totalRoomsQuery = supabase
          .from('rooms')
          .select('room_id', { count: 'exact', head: true })
          .eq('is_deleted', false)
        const availableRoomsQuery = supabase
          .from('rooms')
          .select('room_id', { count: 'exact', head: true })
          .eq('is_deleted', false)
          .eq('status', 'available')
        const occupiedRoomsQuery = supabase
          .from('rooms')
          .select('room_id', { count: 'exact', head: true })
          .eq('is_deleted', false)
          .eq('status', 'occupied')
        const dirtyRoomsQuery = supabase
          .from('rooms')
          .select('room_id', { count: 'exact', head: true })
          .eq('is_deleted', false)
          .eq('status', 'dirty')
        const maintenanceRoomsQuery = supabase
          .from('rooms')
          .select('room_id', { count: 'exact', head: true })
          .eq('is_deleted', false)
          .eq('status', 'maintenance')
        const housekeepingQuery = supabase
          .from('housekeeping_schedules')
          .select('schedule_id', { count: 'exact', head: true })
          .in('status', ['scheduled', 'in_progress'])
        const maintenanceQuery = supabase
          .from('maintenance_requests')
          .select('request_id', { count: 'exact', head: true })
          .eq('is_deleted', false)
          .in('status', ['open', 'in_progress'])

        const queries = [
          invoicesQuery,
          totalBookingsQuery,
          confirmedQuery,
          checkedInQuery,
          arrivalsQuery,
          departuresQuery,
          currentBookingsQuery,
          previousBookingsQuery,
          totalRoomsQuery,
          availableRoomsQuery,
          occupiedRoomsQuery,
          dirtyRoomsQuery,
          maintenanceRoomsQuery,
          housekeepingQuery,
          maintenanceQuery,
        ]
        const filteredQueries = queries.map((query) => applyHotelFilter(query, hotelId))
        const [
          invoiceResult,
          totalBookingsResult,
          confirmedResult,
          checkedInResult,
          arrivalsResult,
          departuresResult,
          currentBookingsResult,
          previousBookingsResult,
          totalRoomsResult,
          availableRoomsResult,
          occupiedRoomsResult,
          dirtyRoomsResult,
          maintenanceRoomsResult,
          housekeepingResult,
          maintenanceResult,
        ] = await Promise.all(filteredQueries)

        const queryError = [
          invoiceResult.error,
          totalBookingsResult.error,
          confirmedResult.error,
          checkedInResult.error,
          arrivalsResult.error,
          departuresResult.error,
          currentBookingsResult.error,
          previousBookingsResult.error,
          totalRoomsResult.error,
          availableRoomsResult.error,
          occupiedRoomsResult.error,
          dirtyRoomsResult.error,
          maintenanceRoomsResult.error,
          housekeepingResult.error,
          maintenanceResult.error,
        ].find(Boolean)
        if (queryError) throw queryError

        const invoiceRows = (invoiceResult.data ?? []) as Array<{
          paid_amount: number | string
          invoice_date: string
        }>
        const currentMonth = currentStart.toISOString().slice(0, 7)
        const previousMonth = previousStart.toISOString().slice(0, 7)
        const currentRevenue = invoiceRows
          .filter((invoice) => invoice.invoice_date?.slice(0, 7) === currentMonth)
          .reduce((sum, invoice) => sum + asAmount(invoice.paid_amount), 0)
        const previousRevenueRows = invoiceRows.filter(
          (invoice) => invoice.invoice_date?.slice(0, 7) === previousMonth
        )
        const previousRevenue = previousRevenueRows.reduce(
          (sum, invoice) => sum + asAmount(invoice.paid_amount),
          0
        )
        const totalRevenue = invoiceRows.reduce(
          (sum, invoice) => sum + asAmount(invoice.paid_amount),
          0
        )
        const totalRooms = totalRoomsResult.count ?? 0
        const occupiedRooms = occupiedRoomsResult.count ?? 0
        const previousBookings = previousBookingsResult.count ?? 0

        const stats: DashboardStats = {
          totalRevenue,
          totalBookings: totalBookingsResult.count ?? 0,
          totalRooms,
          occupancyRate: totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0,
          availableRooms: availableRoomsResult.count ?? 0,
          occupiedRooms,
          dirtyRooms: dirtyRoomsResult.count ?? 0,
          maintenanceRooms: maintenanceRoomsResult.count ?? 0,
          confirmedBookings: confirmedResult.count ?? 0,
          checkedInBookings: checkedInResult.count ?? 0,
          todayArrivals: arrivalsResult.count ?? 0,
          todayDepartures: departuresResult.count ?? 0,
          pendingHousekeeping: housekeepingResult.count ?? 0,
          openMaintenance: maintenanceResult.count ?? 0,
          revenueGrowth: previousRevenueRows.length > 0 && previousRevenue > 0
            ? ((currentRevenue - previousRevenue) / previousRevenue) * 100
            : null,
          bookingGrowth: previousBookings > 0
            ? (((currentBookingsResult.count ?? 0) - previousBookings) / previousBookings) * 100
            : null,
        }
        if (active) setResult({ branchKey: selectedBranch, stats, error: null })
      } catch (error) {
        console.error('Dashboard stats error:', error)
        if (active) {
          setResult({
            branchKey: selectedBranch,
            stats: null,
            error: 'Dashboard metrics could not be loaded.',
          })
        }
      }
    }

    void fetchStats()
    return () => {
      active = false
    }
  }, [branchKey, hotelId])

  const matchesBranch = result?.branchKey === branchKey
  return {
    stats: matchesBranch ? result?.stats ?? null : null,
    loading: branchLoading || branchKey === null || !matchesBranch,
    error: branchError ?? (matchesBranch ? result?.error ?? null : null),
  }
}

export function useMonthlyRevenue(year: number = new Date().getFullYear()) {
  const { branchKey, hotelId, loading: branchLoading, error: branchError } = useBranchKey()
  const [result, setResult] = useState<{
    branchKey: BranchId
    year: number
    data: MonthlyRevenue[]
    years: number[]
    error: string | null
  } | null>(null)

  useEffect(() => {
    if (branchKey === null) return
    const selectedBranch = branchKey
    let active = true

    async function fetchRevenue() {
      try {
        const supabase = createClient()
        const invoicesQuery = supabase
          .from('invoices')
          .select('paid_amount, invoice_date')
          .order('invoice_date')
        const bookingsQuery = supabase
          .from('bookings')
          .select('created_at')
          .eq('is_deleted', false)
          .gte('created_at', `${year}-01-01T00:00:00.000Z`)
          .lt('created_at', `${year + 1}-01-01T00:00:00.000Z`)
        const filteredInvoicesQuery = applyHotelFilter(invoicesQuery, hotelId)
        const filteredBookingsQuery = applyHotelFilter(bookingsQuery, hotelId)

        const [invoiceResult, bookingResult] = await Promise.all([filteredInvoicesQuery, filteredBookingsQuery])
        if (invoiceResult.error) throw invoiceResult.error
        if (bookingResult.error) throw bookingResult.error

        const invoiceRows = (invoiceResult.data ?? []) as Array<{
          paid_amount: number | string
          invoice_date: string
        }>
        const bookingRows = (bookingResult.data ?? []) as Array<{ created_at: string }>
        const yearSet = new Set<number>([new Date().getFullYear()])
        const revenueByMonth = Array.from({ length: 12 }, () => 0)
        const bookingsByMonth = Array.from({ length: 12 }, () => 0)

        invoiceRows.forEach((invoice) => {
          const date = new Date(invoice.invoice_date)
          if (!Number.isNaN(date.getTime())) yearSet.add(date.getFullYear())
          if (date.getFullYear() === year) {
            revenueByMonth[date.getMonth()] += asAmount(invoice.paid_amount)
          }
        })
        bookingRows.forEach((booking) => {
          const date = new Date(booking.created_at)
          if (date.getFullYear() === year) bookingsByMonth[date.getMonth()] += 1
        })

        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
        const data = monthNames.map((month, index) => ({
          month,
          revenue: revenueByMonth[index],
          bookings: bookingsByMonth[index],
        }))

        if (active) {
          setResult({
            branchKey: selectedBranch,
            year,
            data,
            years: [...yearSet].sort((a, b) => b - a),
            error: null,
          })
        }
      } catch (error) {
        console.error('Monthly revenue error:', error)
        if (active) setResult({ branchKey: selectedBranch, year, data: [], years: [year], error: 'Revenue history could not be loaded.' })
      }
    }

    void fetchRevenue()
    return () => {
      active = false
    }
  }, [branchKey, hotelId, year])

  const matches = result?.branchKey === branchKey && result.year === year
  return {
    data: matches ? result?.data ?? [] : [],
    years: matches ? result?.years ?? [year] : [year],
    loading: branchLoading || branchKey === null || !matches,
    error: branchError ?? (matches ? result?.error ?? null : null),
  }
}

export function useHotelOccupancy() {
  const { hotels, selectedBranchId, loading: branchLoading, error: branchError } = useAdminBranch()
  const [result, setResult] = useState<{
    branchId: BranchId
    data: HotelOccupancy[]
    error: string | null
  } | null>(null)

  useEffect(() => {
    if (selectedBranchId === null) return
    const selectedBranch = selectedBranchId
    let active = true

    async function fetchOccupancy() {
      try {
        const supabase = createClient()
        const selectedHotels = selectedBranchId === 'all'
          ? hotels
          : hotels.filter((hotel) => hotel.hotel_id === selectedBranchId)

        const data = await Promise.all(selectedHotels.map(async (hotel) => {
          const roomCount = (status?: string) => {
            let query = supabase
              .from('rooms')
              .select('room_id', { count: 'exact', head: true })
              .eq('is_deleted', false)
              .eq('hotel_id', hotel.hotel_id)
            if (status) query = query.eq('status', status)
            return query
          }

          const [total, occupied, available, dirty, maintenance] = await Promise.all([
            roomCount(),
            roomCount('occupied'),
            roomCount('available'),
            roomCount('dirty'),
            roomCount('maintenance'),
          ])
          const queryError = [total.error, occupied.error, available.error, dirty.error, maintenance.error].find(Boolean)
          if (queryError) throw queryError

          const totalRooms = total.count ?? 0
          const occupiedRooms = occupied.count ?? 0
          return {
            hotel_id: hotel.hotel_id,
            hotel_name: hotel.label,
            total_rooms: totalRooms,
            occupied: occupiedRooms,
            available: available.count ?? 0,
            dirty: dirty.count ?? 0,
            maintenance: maintenance.count ?? 0,
            occupancy_rate: totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0,
          }
        }))

        if (active) setResult({ branchId: selectedBranch, data, error: null })
      } catch (error) {
        console.error('Occupancy error:', error)
        if (active) setResult({
          branchId: selectedBranch,
          data: [],
          error: 'Room occupancy could not be loaded.',
        })
      }
    }

    void fetchOccupancy()
    return () => {
      active = false
    }
  }, [hotels, selectedBranchId])

  const matches = result?.branchId === selectedBranchId
  return {
    data: matches ? result?.data ?? [] : [],
    loading: branchLoading || selectedBranchId === null || !matches,
    error: branchError ?? (matches ? result?.error ?? null : null),
  }
}

export function useDashboardWidgets() {
  const { hotels, selectedBranchId, selectedHotelId, loading: branchLoading, error: branchError } = useAdminBranch()
  const [result, setResult] = useState<{
    branchId: BranchId
    data: DashboardWidgets | null
    error: string | null
  } | null>(null)

  useEffect(() => {
    if (selectedBranchId === null) return
    const selectedBranch = selectedBranchId
    let active = true

    async function fetchWidgets() {
      try {
        const supabase = createClient()
        const today = localDate(new Date())
        const weekEnd = localDate(addDays(new Date(), 7))
        const bookingSelect = `
          booking_id,
          confirmation_no,
          guest_id,
          check_in_date,
          check_out_date,
          total_nights,
          total_amount,
          adults,
          children,
          booking_status,
          guests (first_name, last_name, vip_status),
          hotels (hotel_name),
          channels (channel_name),
          booking_rooms (rooms (room_number), room_types (type_name))
        `

        const upcomingQuery = supabase
          .from('bookings')
          .select(bookingSelect)
          .eq('is_deleted', false)
          .eq('booking_status', 'confirmed')
          .gte('check_in_date', today)
          .lte('check_in_date', weekEnd)
          .order('check_in_date')
          .limit(40)
        const arrivalsQuery = supabase
          .from('bookings')
          .select(bookingSelect)
          .eq('is_deleted', false)
          .eq('booking_status', 'confirmed')
          .eq('check_in_date', today)
          .order('check_in_date')
          .limit(20)
        const departuresQuery = supabase
          .from('bookings')
          .select(bookingSelect)
          .eq('is_deleted', false)
          .eq('booking_status', 'checked_in')
          .eq('check_out_date', today)
          .order('check_out_date')
          .limit(20)
        const recentBookingsQuery = supabase
          .from('bookings')
          .select(bookingSelect)
          .eq('is_deleted', false)
          .order('created_at', { ascending: false })
          .limit(6)
        const recentCheckoutsQuery = supabase
          .from('bookings')
          .select(bookingSelect)
          .eq('is_deleted', false)
          .eq('booking_status', 'checked_out')
          .order('check_out_date', { ascending: false })
          .limit(6)
        const roomAttentionQuery = supabase
          .from('rooms')
          .select('room_id, room_number, status, room_types(type_name)')
          .eq('is_deleted', false)
          .in('status', ['dirty', 'maintenance'])
          .order('room_number')
        const maintenanceQuery = supabase
          .from('maintenance_requests')
          .select('request_id, room_id, title, priority, status, created_at')
          .eq('is_deleted', false)
          .in('status', ['open', 'in_progress'])
          .order('created_at', { ascending: false })
        const invoiceQuery = supabase
          .from('invoices')
          .select(`
            invoice_id,
            invoice_no,
            invoice_date,
            hotel_id,
            guest_id,
            booking_id,
            total_amount,
            paid_amount,
            balance_due,
            status,
            bookings (check_out_date),
            guests (first_name, last_name),
            hotels (hotel_name)
          `)
          .order('invoice_date', { ascending: false })
        const guestActivityQuery = supabase
          .from('bookings')
          .select('guest_id, guests(first_name, last_name, vip_status)')
          .eq('is_deleted', false)
          .order('created_at', { ascending: false })
          .limit(50)

        const queries = [
          upcomingQuery,
          arrivalsQuery,
          departuresQuery,
          recentBookingsQuery,
          recentCheckoutsQuery,
          roomAttentionQuery,
          maintenanceQuery,
          invoiceQuery,
          guestActivityQuery,
        ]
        const filteredQueries = queries.map((query) => applyHotelFilter(query, selectedHotelId))

        const tableBranch = selectedHotelId === null ? 'all' : String(selectedHotelId)
        const tableRequestPromise = fetch(
          `/api/dining/reservations?hotelId=${encodeURIComponent(tableBranch)}`,
          { cache: 'no-store' }
        )
        const [queryResults, tableRequestResponse] = await Promise.all([
          Promise.all(filteredQueries),
          tableRequestPromise,
        ])
        const [
          upcomingResult,
          arrivalsResult,
          departuresResult,
          recentBookingsResult,
          recentCheckoutsResult,
          roomAttentionResult,
          maintenanceResult,
          invoiceResult,
          guestActivityResult,
        ] = queryResults

        const queryError = queryResults.map((query) => query.error).find(Boolean)
        if (queryError) throw queryError

        let tableRequests: TableReservation[] = []
        let tableRequestError: string | null = null
        try {
          if (!tableRequestResponse.ok) throw new Error('Table requests could not be loaded.')
          const payload = await tableRequestResponse.json() as { tables?: TableReservation[]; error?: string }
          if (payload.error) throw new Error(payload.error)
          tableRequests = (payload.tables ?? [])
            .filter((request) => request.status === 'pending')
            .slice(0, 5)
        } catch (error) {
          console.error('Table request widget error:', error)
          tableRequestError = 'New table requests could not be loaded.'
        }

        const bookingRows = (rows: unknown) => ((rows ?? []) as BookingRow[]).map(mapBooking)
        const invoices = (invoiceResult.data ?? []) as InvoiceRow[]
        const invoiceRows = invoices.map((invoice) => {
          const checkout = relatedOne(invoice.bookings)?.check_out_date ?? null
          const guest = relatedOne(invoice.guests)
          const hotel = relatedOne(invoice.hotels)
          return {
            invoice_id: invoice.invoice_id,
            invoice_no: invoice.invoice_no,
            invoice_date: invoice.invoice_date,
            hotel_name: hotel?.hotel_name ?? 'Hotel',
            guest_name: [guest?.first_name, guest?.last_name].filter(Boolean).join(' ') || 'Guest',
            total_amount: asAmount(invoice.total_amount),
            paid_amount: asAmount(invoice.paid_amount),
            balance_due: asAmount(invoice.balance_due),
            status: invoiceStatus(invoice, checkout, today),
          }
        })

        let totalAmount = 0
        let paidAmount = 0
        let pendingAmount = 0
        let overdueAmount = 0
        invoices.forEach((invoice) => {
          const checkout = relatedOne(invoice.bookings)?.check_out_date ?? null
          const balance = asAmount(invoice.balance_due)
          totalAmount += asAmount(invoice.total_amount)
          paidAmount += asAmount(invoice.paid_amount)
          if (balance > 0 && checkout && checkout < today) overdueAmount += balance
          else if (balance > 0) pendingAmount += balance
        })

        const roomRows = (roomAttentionResult.data ?? []) as Array<{
          room_id: number
          room_number: string
          status: string
          room_types: Related<{ type_name: string }>
        }>
        const maintenanceRows = (maintenanceResult.data ?? []) as Array<{
          request_id: number
          room_id: number | null
          title: string
          priority: string
          status: string
          created_at: string
        }>
        const priorityRanks: Record<string, number> = {
          critical: 0,
          urgent: 1,
          high: 2,
          medium: 3,
          normal: 4,
          low: 5,
        }
        const attention: AttentionItem[] = [
          ...roomRows.map((room) => {
            const type = relatedOne(room.room_types)?.type_name
            return {
              id: `room-${room.room_id}`,
              title: `Room ${room.room_number}`,
              detail: type ?? 'Room needs attention',
              status: room.status,
              entity: 'room' as const,
              priority: room.status === 'maintenance' ? 'high' : 'normal',
              priorityRank: room.status === 'maintenance' ? 2 : 4,
              createdAt: '',
            }
          }),
          ...maintenanceRows.map((request) => ({
            id: `maintenance-${request.request_id}`,
            title: request.title,
            detail: request.room_id ? `Room ID ${request.room_id}` : 'Hotel maintenance',
            status: request.status,
            entity: 'maintenance' as const,
            priority: request.priority,
            priorityRank: priorityRanks[request.priority] ?? 5,
            createdAt: request.created_at,
          })),
        ].sort((a, b) => a.priorityRank - b.priorityRank || a.createdAt.localeCompare(b.createdAt)).slice(0, 10)

        const activityRows = (guestActivityResult.data ?? []) as GuestActivityRow[]
        const uniqueGuests = new Map<number, { name: string; vip_status: string; bookings: number }>()
        activityRows.forEach((row) => {
          const guest = relatedOne(row.guests)
          if (!guest) return
          const existing = uniqueGuests.get(row.guest_id)
          if (existing) {
            existing.bookings += 1
          } else {
            uniqueGuests.set(row.guest_id, {
              name: [guest.first_name, guest.last_name].filter(Boolean).join(' ') || 'Guest',
              vip_status: guest.vip_status ?? 'none',
              bookings: 1,
            })
          }
        })
        const guestIds = [...uniqueGuests.keys()]
        let loyaltyRows: Array<{ guest_id: number; loyalty_tiers: Related<{ tier_name: string }> }> = []
        if (guestIds.length > 0) {
          const loyaltyResult = await supabase
            .from('loyalty_program')
            .select('guest_id, loyalty_tiers(tier_name)')
            .in('guest_id', guestIds)
          if (loyaltyResult.error) throw loyaltyResult.error
          loyaltyRows = (loyaltyResult.data ?? []) as typeof loyaltyRows
        }
        const tierByGuest = new Map(
          loyaltyRows.map((row) => [row.guest_id, relatedOne(row.loyalty_tiers)?.tier_name ?? 'Classic'])
        )
        const guests: GuestSummary[] = [...uniqueGuests.entries()].slice(0, 8).map(([guest_id, guest]) => ({
          guest_id,
          ...guest,
          loyalty_tier: tierByGuest.get(guest_id) ?? guest.vip_status ?? 'Classic',
        }))

        const data: DashboardWidgets = {
          upcomingStays: bookingRows(upcomingResult.data),
          todayArrivals: bookingRows(arrivalsResult.data),
          todayDepartures: bookingRows(departuresResult.data),
          recentBookings: bookingRows(recentBookingsResult.data),
          recentCheckouts: bookingRows(recentCheckoutsResult.data),
          invoices: invoiceRows.slice(0, 6),
          invoiceSummary: {
            totalAmount,
            paidAmount,
            pendingAmount,
            overdueAmount,
            collectionRate: totalAmount > 0 ? Math.round((paidAmount / totalAmount) * 100) : 0,
          },
          attention,
          guests,
          tableRequests,
          tableRequestError,
        }

        if (active) setResult({ branchId: selectedBranch, data, error: null })
      } catch (error) {
        console.error('Dashboard widgets error:', error)
        if (active) setResult({
          branchId: selectedBranch,
          data: null,
          error: 'Dashboard activity could not be loaded.',
        })
      }
    }

    void fetchWidgets()
    return () => {
      active = false
    }
  }, [hotels, selectedBranchId, selectedHotelId])

  const matches = result?.branchId === selectedBranchId
  return {
    data: matches ? result?.data ?? null : null,
    loading: branchLoading || selectedBranchId === null || !matches,
    error: branchError ?? (matches ? result?.error ?? null : null),
  }
}

export function useTodayArrivals() {
  const { data, loading, error } = useDashboardWidgets()
  return {
    data: (data?.todayArrivals ?? []).map((booking) => ({
      ...booking,
      room_number: booking.room_number ?? null,
      adults: booking.adults ?? 0,
      children: booking.children ?? 0,
    })),
    loading,
    error,
  }
}

export function useTodayDepartures() {
  const { data, loading, error } = useDashboardWidgets()
  return { data: data?.todayDepartures ?? [], loading, error }
}

export function useRecentBookings() {
  const { data, loading, error } = useDashboardWidgets()
  return { data: data?.recentCheckouts ?? [], loading, error }
}
