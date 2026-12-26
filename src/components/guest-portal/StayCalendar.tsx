'use client'

import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils/cn'

function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function monthLabel(d: Date) {
  return d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
}

function daysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}

export default function StayCalendar({
  checkIn,
  checkOut,
  nightlyRate,
  onChange,
}: {
  checkIn: string
  checkOut: string
  nightlyRate: number
  onChange: (checkIn: string, checkOut: string) => void
}) {
  const today = ymd(new Date())
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })

  const months = useMemo(() => {
    const second = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)
    return [cursor, second]
  }, [cursor])

  function pick(day: string) {
    if (day < today) return
    if (!checkIn || (checkIn && checkOut) || day <= checkIn) {
      onChange(day, '')
      return
    }
    onChange(checkIn, day)
  }

  const priceLabel = nightlyRate > 0
    ? `PKR ${nightlyRate.toLocaleString('en-PK')}`
    : ''

  return (
    <div className="bg-white">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-[13px] text-heading">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-heading text-[11px] text-white">i</span>
            Select your dates
          </p>
          <h1 className="mt-4 font-display text-[32px] text-heading">Select your dates</h1>
        </div>
        <p className="hidden text-[14px] text-body sm:block">
          Check-In {checkIn || '—'} <span className="mx-2">-</span> Check-Out {checkOut || '—'}
        </p>
      </div>
      <p className="mb-4 text-[13px] text-body">
        {nightlyRate > 0
          ? `Each date shows this room's nightly rate of PKR ${nightlyRate.toLocaleString('en-PK')}. The check-out morning is not charged.`
          : 'Choose a room type to see its nightly rate. The bill is that rate multiplied by the number of nights.'}
      </p>
      <div className="grid gap-8 border border-border bg-white p-4 md:grid-cols-2 md:p-6">
        {months.map((month, idx) => {
          const year = month.getFullYear()
          const m = month.getMonth()
          const firstDow = new Date(year, m, 1).getDay()
          const count = daysInMonth(year, m)
          const cells: Array<string | null> = [
            ...Array.from({ length: firstDow }, () => null),
            ...Array.from({ length: count }, (_, i) => ymd(new Date(year, m, i + 1))),
          ]
          return (
            <div key={idx}>
              <div className="mb-4 flex items-center justify-between">
                {idx === 0 ? (
                  <button
                    type="button"
                    aria-label="Previous month"
                    onClick={() => setCursor(new Date(year, m - 1, 1))}
                    className="flex h-8 w-8 items-center justify-center border border-border"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                ) : (
                  <span />
                )}
                <p className="font-display text-[20px] text-heading">{monthLabel(month)}</p>
                {idx === 1 ? (
                  <button
                    type="button"
                    aria-label="Next month"
                    onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
                    className="flex h-8 w-8 items-center justify-center border border-border"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                ) : (
                  <span />
                )}
              </div>
              <div className="grid grid-cols-7 text-center text-[11px] uppercase tracking-[0.08em] text-body">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="py-2">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {cells.map((day, i) => {
                  if (!day) return <div key={`e-${i}`} className="min-h-[64px] border border-border/60" />
                  const past = day < today
                  const inRange = checkIn && checkOut && day >= checkIn && day < checkOut
                  const selected = day === checkIn || day === checkOut
                  const isCheckout = Boolean(checkOut) && day === checkOut
                  return (
                    <button
                      key={day}
                      type="button"
                      disabled={past}
                      onClick={() => pick(day)}
                      className={cn(
                        'min-h-[64px] border border-border/60 px-1 py-1 text-left text-[13px]',
                        past && 'bg-[#f3eee8] text-body/40 line-through',
                        selected && 'bg-heading text-white',
                        inRange && !selected && 'bg-cream',
                        !past && !selected && 'hover:bg-cream'
                      )}
                    >
                      <span className="pointer-events-none block">{Number(day.slice(-2))}</span>
                      {!past && isCheckout && (
                        <span className={cn('pointer-events-none mt-1 block text-[11px]', selected ? 'text-white/80' : 'text-body')}>
                          Check-out
                        </span>
                      )}
                      {!past && !isCheckout && priceLabel && (
                        <span className={cn('pointer-events-none mt-1 block text-[11px]', selected ? 'text-white/80' : 'text-body')}>
                          {priceLabel}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
