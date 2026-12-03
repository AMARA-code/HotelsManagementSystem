'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Minus, Plus, Search } from 'lucide-react'
import { branches } from '@/lib/constants/branches'
import {
  DEFAULT_BRANCH_SLUG,
  LAST_BRANCH_KEY,
  branchHref,
  findHotelForBranch,
  type BranchSlug,
  type HotelLike,
} from '@/lib/constants/hotelBranch'
import { cn } from '@/lib/utils/cn'

function todayYMD() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function addDays(ymd: string, days: number) {
  const [y, m, d] = ymd.split('-').map(Number)
  const next = new Date(y, m - 1, d + days)
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`
}

function Stepper({
  label,
  value,
  min,
  onChange,
}: {
  label: string
  value: number
  min: number
  onChange: (n: number) => void
}) {
  return (
    <div className="flex min-w-[72px] flex-col gap-0.5 px-3 py-2 lg:px-4">
      <span className="text-[11px] font-medium text-primary">{label}</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          onClick={() => onChange(Math.max(min, value - 1))}
          className="flex h-7 w-7 items-center justify-center text-heading hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="w-5 text-center text-[13px] text-heading">{value}</span>
        <button
          type="button"
          aria-label={`Increase ${label}`}
          onClick={() => onChange(value + 1)}
          className="flex h-7 w-7 items-center justify-center text-heading hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}

export default function BookingBar({
  hotels,
  defaultSlug,
  onDestinationChange,
  variant = 'hero',
  id,
  className,
}: {
  hotels: HotelLike[]
  defaultSlug?: BranchSlug
  onDestinationChange?: (slug: BranchSlug) => void
  variant?: 'hero' | 'compact'
  id?: string
  className?: string
}) {
  const [slug, setSlug] = useState<BranchSlug>(() => {
    if (defaultSlug) return defaultSlug
    try {
      const stored = localStorage.getItem(LAST_BRANCH_KEY) as BranchSlug | null
      if (stored === 'karachi' || stored === 'islamabad' || stored === 'lahore') return stored
    } catch {
      /* ignore */
    }
    return DEFAULT_BRANCH_SLUG
  })
  const [checkIn, setCheckIn] = useState(todayYMD())
  const [checkOut, setCheckOut] = useState(addDays(todayYMD(), 1))
  const [rooms, setRooms] = useState(1)
  const [adults, setAdults] = useState(2)
  const [children, setChildren] = useState(0)
  const slugValue = slug

  const checkoutMin = useMemo(() => addDays(checkIn, 1), [checkIn])

  function chooseDestination(next: BranchSlug) {
    setSlug(next)
    try {
      localStorage.setItem(LAST_BRANCH_KEY, next)
    } catch {
      /* ignore */
    }
    onDestinationChange?.(next)
  }

  function bookNow() {
    const hotel = findHotelForBranch(hotels, slugValue)
    const params = new URLSearchParams({
      destination: slugValue,
      checkIn,
      checkOut,
      rooms: String(rooms),
      adults: String(adults),
      children: String(children),
    })
    if (hotel) params.set('hotelId', String(hotel.hotel_id))
    try {
      localStorage.setItem(LAST_BRANCH_KEY, slugValue)
    } catch {
      /* ignore */
    }
    window.open(`/book?${params.toString()}`, '_blank', 'noopener,noreferrer')
  }

  const fieldClass =
    'h-8 w-full bg-transparent text-[13px] text-heading focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30'

  return (
    <div
      id={id}
      className={cn(
        'w-full border-y border-border bg-white',
        variant === 'compact' && 'border-t-0',
        className
      )}
    >
      <div className="mx-auto flex max-w-[1400px] flex-col lg:flex-row lg:items-stretch">
        <div className="grid flex-1 grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(5,minmax(0,1fr))]">
          <label className="flex flex-col gap-0.5 border-border px-4 py-2 sm:border-r">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-primary">
              <Search className="h-3.5 w-3.5" />
              Where do you want to go?
            </span>
            <select
              value={slugValue}
              onChange={(e) => chooseDestination(e.target.value as BranchSlug)}
              className={cn(fieldClass, 'font-display text-[14px]')}
              aria-label="Choose destination"
            >
              {branches.map((b) => (
                <option key={b.slug} value={b.slug}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-0.5 border-border px-4 py-2 sm:border-r">
            <span className="text-[11px] font-medium text-primary">Check-in</span>
            <input
              type="date"
              value={checkIn}
              min={todayYMD()}
              onChange={(e) => {
                const v = e.target.value
                setCheckIn(v)
                if (checkOut <= v) setCheckOut(addDays(v, 1))
              }}
              className={fieldClass}
            />
          </label>
          <label className="flex flex-col gap-0.5 border-border px-4 py-2 sm:border-r">
            <span className="text-[11px] font-medium text-primary">Check-out</span>
            <input
              type="date"
              value={checkOut}
              min={checkoutMin}
              onChange={(e) => setCheckOut(e.target.value)}
              className={fieldClass}
            />
          </label>
          <div className="border-border sm:border-r">
            <Stepper label="Rooms" value={rooms} min={1} onChange={setRooms} />
          </div>
          <div className="border-border sm:border-r">
            <Stepper label="Adults" value={adults} min={1} onChange={setAdults} />
          </div>
          <div>
            <Stepper label="Children" value={children} min={0} onChange={setChildren} />
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-stretch justify-center border-border px-4 py-2 lg:w-[160px] lg:border-l">
          <button type="button" onClick={bookNow} className="btn-primary w-full">
            Book Now
          </button>
          <Link
            href="/my-account"
            className="mt-1 text-center text-[11px] text-heading underline decoration-heading/40 underline-offset-4 hover:text-primary"
          >
            Modify Reservation
          </Link>
        </div>
      </div>
      {variant === 'hero' ? (
        <span className="sr-only">
          Destination can also be changed from Our Destinations. Current hotel page: {branchHref(slugValue, hotels)}
        </span>
      ) : null}
    </div>
  )
}