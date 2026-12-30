import { createClient } from '@/lib/supabase/client'

// Keep this transition behavior unchanged when moving it to a scheduled server-side job.
export async function autoTransitionBookings(): Promise<void> {
  const supabase = createClient()
  // Today's date in Pakistan as YYYY-MM-DD (toISOString() gives the UTC date,
  // which is still "yesterday" between midnight and 5 AM in Pakistan)
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Karachi',
  }).format(new Date())

  try {
    // Pending bookings whose check-in date has passed become expired
    const { error: expireError } = await supabase
      .from('bookings')
      .update({ booking_status: 'expired' })
      .eq('booking_status', 'pending')
      .eq('is_deleted', false)
      .lt('check_in_date', today)

    if (expireError) {
      console.error('autoTransitionBookings expire error:', expireError.message)
    }

    const { data: toCheckIn } = await supabase
      .from('bookings')
      .select('booking_id')
      .eq('booking_status', 'confirmed')
      .eq('is_deleted', false)
      .lte('check_in_date', today)
      .gt('check_out_date', today)

    if (toCheckIn && toCheckIn.length > 0) {
      await supabase
        .from('bookings')
        .update({ booking_status: 'checked_in' })
        .in('booking_id', toCheckIn.map((booking: { booking_id: number }) => booking.booking_id))
    }

    const { data: toCheckOut } = await supabase
      .from('bookings')
      .select('booking_id')
      .eq('booking_status', 'checked_in')
      .eq('is_deleted', false)
      .lte('check_out_date', today)

    if (toCheckOut && toCheckOut.length > 0) {
      await supabase
        .from('bookings')
        .update({ booking_status: 'checked_out' })
        .in('booking_id', toCheckOut.map((booking: { booking_id: number }) => booking.booking_id))
    }

    const { data: wronglyOut } = await supabase
      .from('bookings')
      .select('booking_id')
      .eq('booking_status', 'checked_out')
      .eq('is_deleted', false)
      .lte('check_in_date', today)
      .gt('check_out_date', today)

    if (wronglyOut && wronglyOut.length > 0) {
      await supabase
        .from('bookings')
        .update({ booking_status: 'checked_in' })
        .in('booking_id', wronglyOut.map((booking: { booking_id: number }) => booking.booking_id))
    }

    const { data: missedStay } = await supabase
      .from('bookings')
      .select('booking_id')
      .eq('booking_status', 'confirmed')
      .eq('is_deleted', false)
      .lt('check_out_date', today)

    if (missedStay && missedStay.length > 0) {
      await supabase
        .from('bookings')
        .update({ booking_status: 'checked_out' })
        .in('booking_id', missedStay.map((booking: { booking_id: number }) => booking.booking_id))
    }

    const { data: activeBookingRooms } = await supabase
      .from('bookings')
      .select('booking_rooms(room_id)')
      .eq('booking_status', 'checked_in')
      .eq('is_deleted', false)

    const occupiedRoomIds: number[] = (activeBookingRooms ?? []).flatMap(
      (booking: { booking_rooms?: Array<{ room_id: number }> }) =>
        (booking.booking_rooms ?? []).map((bookingRoom) => bookingRoom.room_id)
    )
    const occupiedSet = new Set(occupiedRoomIds)

    const { data: allRooms } = await supabase
      .from('rooms')
      .select('room_id, status')
      .eq('is_deleted', false)

    if (!allRooms) return

    const shouldBeOccupied = allRooms
      .filter((room: { room_id: number; status: string }) =>
        occupiedSet.has(room.room_id) && room.status !== 'occupied'
      )
      .map((room: { room_id: number }) => room.room_id)

    const shouldBeAvailable = allRooms
      .filter((room: { room_id: number; status: string }) =>
        !occupiedSet.has(room.room_id) && room.status === 'occupied'
      )
      .map((room: { room_id: number }) => room.room_id)

    await Promise.all([
      shouldBeOccupied.length > 0
        ? supabase.from('rooms').update({ status: 'occupied' }).in('room_id', shouldBeOccupied)
        : Promise.resolve(),
      shouldBeAvailable.length > 0
        ? supabase.from('rooms').update({ status: 'available' }).in('room_id', shouldBeAvailable)
        : Promise.resolve(),
    ])
  } catch (error) {
    console.error('autoTransitionBookings error:', error)
  }
}