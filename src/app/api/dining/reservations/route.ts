import { NextResponse } from 'next/server'
import {
  parseHotelId,
  requireDiningStaff,
} from '@/lib/dining/server'
import {
  listDiningReservations,
  updateDiningReservationStatus,
} from '@/lib/dining/reservations'
import type { ReservationStatus } from '@/lib/dining/server'

export async function GET(request: Request) {
  if (!(await requireDiningStaff())) {
    return NextResponse.json({ error: 'An active admin or staff session is required.' }, { status: 401 })
  }
  try {
    const hotelId = new URL(request.url).searchParams.get('hotelId')
    const tables = await listDiningReservations(hotelId)
    return NextResponse.json({ tables })
  } catch (error) {
    console.error('[dining/reservations] list failed:', error)
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Reservations could not be loaded.' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  if (!(await requireDiningStaff())) {
    return NextResponse.json({ error: 'An active admin or staff session is required.' }, { status: 401 })
  }

  try {
    const body = await request.json() as { id?: unknown; status?: unknown; hotelId?: unknown }
    const id = String(body.id ?? '').trim()
    const status = String(body.status ?? '')
    const hotelId = body.hotelId == null || body.hotelId === 'all' ? null : parseHotelId(body.hotelId)
    const validStatuses = ['confirmed', 'declined', 'completed', 'no_show', 'cancelled', 'pending']
    if (!id || !validStatuses.includes(status)) {
      return NextResponse.json({ error: 'A valid reservation and status are required.' }, { status: 400 })
    }
    if (body.hotelId != null && body.hotelId !== 'all' && !hotelId) {
      return NextResponse.json({ error: 'Select a valid hotel branch.' }, { status: 400 })
    }

    const result = await updateDiningReservationStatus(id, status as ReservationStatus, hotelId)
    if (!result) {
      return NextResponse.json({ error: 'Reservation not found in the selected branch.' }, { status: 404 })
    }
    return NextResponse.json({ ok: true, ...result })
  } catch (error) {
    console.error('[dining/reservations] update failed:', error)
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Reservation could not be updated.' }, { status: 500 })
  }
}
