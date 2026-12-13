'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { autoTransitionBookings } from '@/lib/bookings/autoTransitionBookings'
import { useAdminBranch } from '@/lib/hooks/useAdminBranch'

export { autoTransitionBookings } from '@/lib/bookings/autoTransitionBookings'

export interface Booking {
  booking_id: number
  confirmation_no: string
  check_in_date: string
  check_out_date: string
  total_nights: number
  adults: number
  children: number
  total_amount: number
  tax_amount: number
  booking_status: string
  booking_source: string
  special_requests: string | null
  loyalty_points_earned: number
  created_at: string

  // ── Payment fields ───────────────────────────────────────────────────
  payment_method: string | null
  advance_payment_amount: number | null
  discount_amount: number | null
  discount_applied: boolean
  payment_status: string | null
  jazzcash_screenshot_url: string | null
  jazzcash_sender_number: string | null
  jazzcash_transaction_id: string | null

  guest: {
    guest_id: number
    first_name: string
    last_name: string
    email: string
    phone: string
    nationality: string | null
    vip_status: string
  }
  hotel: {
    hotel_id: number
    hotel_name: string
    hotel_code: string
  }
  channel: {
    channel_name: string
    channel_type: string
  }
  rate_plan: {
    plan_name: string
    meal_plan: string
  }
  booking_rooms: {
    room_id: number
    rate_per_night: number
    room: {
      room_number: string
      floor_number: number
    }
    room_type: {
      type_name: string
      type_category: string
    }
  }[]
  paid_amount?: number
}

export interface BookingFilters {
  search: string
  status: string
  hotel_id: string
  channel_type: string
  date_from: string
  date_to: string
}

// ── useBookings ────────────────────────────────────────────────────────────
export function useBookings(filters: BookingFilters) {
  const { selectedBranchId, selectedHotelId, loading: branchLoading } = useAdminBranch()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading]   = useState(true)
  const [total, setTotal]       = useState(0)

  const fetchBookings = useCallback(async () => {
    if (branchLoading || selectedBranchId === null) return
    setLoading(true)
    try {
      const supabase = createClient()

      let query = supabase
        .from('bookings')
        .select(`
          booking_id,
          confirmation_no,
          check_in_date,
          check_out_date,
          total_nights,
          adults,
          children,
          total_amount,
          tax_amount,
          booking_status,
          booking_source,
          special_requests,
          loyalty_points_earned,
          created_at,
          payment_method,
          advance_payment_amount,
          discount_amount,
          discount_applied,
          payment_status,
          jazzcash_screenshot_url,
          jazzcash_sender_number,
          jazzcash_transaction_id,
          guests!inner (
            guest_id,
            first_name,
            last_name,
            email,
            phone,
            nationality,
            vip_status
          ),
          hotels!inner (
            hotel_id,
            hotel_name,
            hotel_code
          ),
          channels (
            channel_name,
            channel_type
          ),
          room_rate_plans (
            plan_name,
            meal_plan
          ),
          booking_rooms (
            room_id,
            rate_per_night,
            rooms (
              room_number,
              floor_number
            ),
            room_types (
              type_name,
              type_category
            )
          ),
          invoices (
            paid_amount,
            total_amount
          )
        `)
        .eq('is_deleted', false)
        .order('booking_id', { ascending: false })

      if (selectedHotelId !== null) {
        query = query.eq('hotel_id', selectedHotelId)
      } else if (filters.hotel_id && filters.hotel_id !== 'all') {
        query = query.eq('hotel_id', parseInt(filters.hotel_id))
      }

      if (filters.status && filters.status !== 'all') {
        query = query.eq('booking_status', filters.status)
      }
      if (filters.date_from) {
        query = query.gte('check_in_date', filters.date_from)
      }
      if (filters.date_to) {
        query = query.lte('check_in_date', filters.date_to)
      }

      const { data, error } = await query
      if (error) throw error

      let result = (data ?? []).map((b: any) => ({
        booking_id:               b.booking_id,
        confirmation_no:          b.confirmation_no,
        check_in_date:            b.check_in_date,
        check_out_date:           b.check_out_date,
        total_nights:             b.total_nights,
        adults:                   b.adults,
        children:                 b.children,
        total_amount:             b.total_amount,
        tax_amount:               b.tax_amount,
        booking_status:           b.booking_status,
        booking_source:           b.booking_source,
        special_requests:         b.special_requests,
        loyalty_points_earned:    b.loyalty_points_earned,
        created_at:               b.created_at,
        payment_method:           b.payment_method ?? null,
        advance_payment_amount:   b.advance_payment_amount ?? null,
        discount_amount:          b.discount_amount ?? null,
        discount_applied:         b.discount_applied ?? false,
        payment_status:           b.payment_status ?? null,
        jazzcash_screenshot_url:  b.jazzcash_screenshot_url ?? null,
        jazzcash_sender_number:   b.jazzcash_sender_number ?? null,
        jazzcash_transaction_id:  b.jazzcash_transaction_id ?? null,
        guest:                    b.guests,
        hotel:                    b.hotels,
        channel:                  b.channels,
        rate_plan:                b.room_rate_plans,
        booking_rooms: (b.booking_rooms ?? []).map((br: any) => ({
          room_id:        br.room_id,
          rate_per_night: br.rate_per_night,
          room:           br.rooms,
          room_type:      br.room_types,
        })),
        paid_amount: (
          Array.isArray(b.invoices)
            ? b.invoices[0]?.paid_amount
            : (b.invoices as any)?.paid_amount
        ) ?? 0,
      }))

      if (filters.search) {
        const s = filters.search.toLowerCase()
        result = result.filter(b =>
          b.confirmation_no.toLowerCase().includes(s) ||
          b.guest?.first_name?.toLowerCase().includes(s) ||
          b.guest?.last_name?.toLowerCase().includes(s) ||
          b.guest?.email?.toLowerCase().includes(s)
        )
      }

      if (filters.channel_type && filters.channel_type !== 'all') {
        result = result.filter(b => b.channel?.channel_type === filters.channel_type)
      }

      setBookings(result)
      setTotal(result.length)
    } catch (err) {
      console.error('Bookings fetch error:', err)
      toast.error('Failed to load bookings')
    } finally {
      setLoading(false)
    }
  }, [branchLoading, filters, selectedBranchId, selectedHotelId])

  useEffect(() => {
    if (branchLoading || selectedBranchId === null) return
    autoTransitionBookings().then(() => fetchBookings())
  }, [branchLoading, fetchBookings, selectedBranchId])

  return { bookings, loading, total, refetch: fetchBookings }
}

// ── useBooking (single) ────────────────────────────────────────────────────
export function useBooking(id: number) {
  const { selectedBranchId, selectedHotelId } = useAdminBranch()
  const [booking, setBooking] = useState<Booking | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchBooking = async () => {
      await autoTransitionBookings()

      try {
        const supabase = createClient()
        let query = supabase
          .from('bookings')
          .select(`
            booking_id,
            confirmation_no,
            check_in_date,
            check_out_date,
            total_nights,
            adults,
            children,
            total_amount,
            tax_amount,
            booking_status,
            booking_source,
            special_requests,
            loyalty_points_earned,
            created_at,
            payment_method,
            advance_payment_amount,
            discount_amount,
            discount_applied,
            payment_status,
            jazzcash_screenshot_url,
            jazzcash_sender_number,
            jazzcash_transaction_id,
            guests (
              guest_id,
              first_name,
              last_name,
              email,
              phone,
              nationality,
              vip_status
            ),
            hotels (
              hotel_id,
              hotel_name,
              hotel_code
            ),
            channels (
              channel_name,
              channel_type
            ),
            room_rate_plans (
              plan_name,
              meal_plan
            ),
            booking_rooms (
              room_id,
              rate_per_night,
              rooms (
                room_number,
                floor_number
              ),
              room_types (
                type_name,
                type_category
              )
            ),
            invoices (
              paid_amount,
              total_amount,
              balance_due
            )
          `)
          .eq('booking_id', id)
          .eq('is_deleted', false)
        if (selectedHotelId !== null) query = query.eq('hotel_id', selectedHotelId)
        const { data, error } = await query.single()

        if (error) throw error

        setBooking({
          booking_id:               data.booking_id,
          confirmation_no:          data.confirmation_no,
          check_in_date:            data.check_in_date,
          check_out_date:           data.check_out_date,
          total_nights:             data.total_nights,
          adults:                   data.adults,
          children:                 data.children,
          total_amount:             data.total_amount,
          tax_amount:               data.tax_amount,
          booking_status:           data.booking_status,
          booking_source:           data.booking_source,
          special_requests:         data.special_requests,
          loyalty_points_earned:    data.loyalty_points_earned,
          created_at:               data.created_at,
          payment_method:           (data as any).payment_method ?? null,
          advance_payment_amount:   (data as any).advance_payment_amount ?? null,
          discount_amount:          (data as any).discount_amount ?? null,
          discount_applied:         (data as any).discount_applied ?? false,
          payment_status:           (data as any).payment_status ?? null,
          jazzcash_screenshot_url:  (data as any).jazzcash_screenshot_url ?? null,
          jazzcash_sender_number:   (data as any).jazzcash_sender_number ?? null,
          jazzcash_transaction_id:  (data as any).jazzcash_transaction_id ?? null,
          guest:                    data.guests as any,
          hotel:                    data.hotels as any,
          channel:                  data.channels as any,
          rate_plan:                data.room_rate_plans as any,
          booking_rooms: (data.booking_rooms ?? []).map((br: any) => ({
            room_id:        br.room_id,
            rate_per_night: br.rate_per_night,
            room:           br.rooms,
            room_type:      br.room_types,
          })),
          paid_amount: (
            Array.isArray((data as any).invoices)
              ? (data as any).invoices[0]?.paid_amount
              : (data as any).invoices?.paid_amount
          ) ?? 0,
        })
      } catch (err) {
        console.error('Booking fetch error:', err)
      } finally {
        setLoading(false)
      }
    }

    if (id && selectedBranchId !== null) fetchBooking()
  }, [id, selectedBranchId, selectedHotelId])

  return { booking, loading }
}

// ── updateBookingStatus ────────────────────────────────────────────────────
export async function updateBookingStatus(
  bookingId: number,
  status: string,
  roomIds?: number[]
) {
  const supabase = createClient()

  const { error } = await supabase
    .from('bookings')
    .update({ booking_status: status })
    .eq('booking_id', bookingId)

  if (error) throw error

  if (roomIds && roomIds.length > 0) {
    const roomStatus =
      status === 'checked_in'  ? 'occupied'  :
      status === 'checked_out' ? 'available' :
      status === 'cancelled'   ? 'available' : null

    if (roomStatus) {
      await supabase
        .from('rooms')
        .update({ status: roomStatus })
        .in('room_id', roomIds)
    }
  }
}