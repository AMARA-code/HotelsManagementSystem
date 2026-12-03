'use client'

import { useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import StayCalendar from '@/components/guest-portal/StayCalendar'
import { branches } from '@/lib/constants/branches'
import { findHotelForBranch, type BranchSlug, type HotelLike } from '@/lib/constants/hotelBranch'

type RoomType = {
  room_type_id: number
  hotel_id: number
  type_name: string
  base_price: number | string
}

export default function StayBookingBoard({
  hotels,
  roomTypes,
  defaultSlug,
  defaultHotelId,
}: {
  hotels: HotelLike[]
  roomTypes: RoomType[]
  defaultSlug: BranchSlug
  defaultHotelId?: number
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') ?? '')
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') ?? '')
  const [roomTypeId, setRoomTypeId] = useState(searchParams.get('roomTypeId') ?? '')

  const hotelId = defaultHotelId ?? findHotelForBranch(hotels, defaultSlug)?.hotel_id
  const rooms = useMemo(
    () => (hotelId ? roomTypes.filter((r) => r.hotel_id === hotelId) : roomTypes),
    [hotelId, roomTypes]
  )
  const nightlyFrom = rooms.length ? Math.min(...rooms.map((r) => Number(r.base_price))) : 0
  const branch = branches.find((b) => b.slug === defaultSlug)

  function continueBooking() {
    if (!checkIn || !checkOut) return
    const params = new URLSearchParams(searchParams.toString())
    params.set('checkIn', checkIn)
    params.set('checkOut', checkOut)
    params.set('destination', defaultSlug)
    if (hotelId) params.set('hotelId', String(hotelId))
    if (roomTypeId) params.set('roomTypeId', roomTypeId)
    router.replace(`/book?${params.toString()}`, { scroll: false })
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-8">
      <p className="text-[12px] uppercase tracking-[0.16em] text-body">{branch?.name}</p>
      <StayCalendar
        checkIn={checkIn}
        checkOut={checkOut}
        nightlyFrom={nightlyFrom}
        onChange={(a, b) => {
          setCheckIn(a)
          setCheckOut(b)
        }}
      />
      <div className="mt-8 grid gap-4 border border-border bg-cream p-5 md:grid-cols-[1.4fr_auto] md:items-end">
        <label>
          <span className="guest-label">Room type</span>
          <select className="guest-input bg-white" value={roomTypeId} onChange={(e) => setRoomTypeId(e.target.value)}>
            <option value="">Select a room</option>
            {rooms.map((r) => (
              <option key={r.room_type_id} value={r.room_type_id}>
                {r.type_name} · from PKR {Number(r.base_price).toLocaleString('en-PK')}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="btn-primary h-12"
          disabled={!checkIn || !checkOut || !roomTypeId}
          onClick={continueBooking}
        >
          Continue to book
        </button>
      </div>
    </div>
  )
}
