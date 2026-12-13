'use client'

import Link from 'next/link'
import { ArrowRight, BedDouble, CalendarDays, CreditCard, Users, UtensilsCrossed, Wrench } from 'lucide-react'
import EmptyState from '@/components/shared/EmptyState'
import ErrorState from '@/components/shared/ErrorState'
import StatusBadge from '@/components/shared/StatusBadge'
import type { DashboardWidgets } from '@/lib/hooks/useDashboard'
import { formatCurrency, formatDate } from '@/lib/utils/formatters'

type Props = {
  data: DashboardWidgets | null
  loading: boolean
  error: string | null
}

function Panel({ title, icon: Icon, href, children }: {
  title: string
  icon: typeof CalendarDays
  href?: string
  children: React.ReactNode
}) {
  return (
    <section className="dashboard-card overflow-hidden rounded-xl">
      <header className="flex items-center justify-between border-b border-warm-200 px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-warm-900">
          <Icon className="h-4 w-4 text-warm-600" />
          {title}
        </h2>
        {href && (
          <Link href={href} className="inline-flex items-center gap-1 text-xs font-medium text-azure-700 hover:text-azure-900">
            View all <ArrowRight className="h-3 w-3" />
          </Link>
        )}
      </header>
      {children}
    </section>
  )
}

export default function DashboardActivityPanels({ data, loading, error }: Props) {
  const upcoming = data?.upcomingStays ?? []
  const today = new Date()
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const tomorrowDate = new Date(today)
  tomorrowDate.setDate(tomorrowDate.getDate() + 1)
  const tomorrowKey = `${tomorrowDate.getFullYear()}-${String(tomorrowDate.getMonth() + 1).padStart(2, '0')}-${String(tomorrowDate.getDate()).padStart(2, '0')}`
  const groups = [
    { title: 'Today', stays: upcoming.filter((stay) => stay.check_in_date === todayKey) },
    { title: 'Tomorrow', stays: upcoming.filter((stay) => stay.check_in_date === tomorrowKey) },
    { title: 'This week', stays: upcoming.filter((stay) => stay.check_in_date !== todayKey && stay.check_in_date !== tomorrowKey) },
  ]

  if (error) return <ErrorState message={error} />

  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <Panel title="Upcoming stays" icon={CalendarDays} href="/bookings">
        {loading ? (
          <div className="space-y-2 p-4">{[1, 2, 3].map((item) => <div key={item} className="h-10 animate-pulse rounded-lg bg-warm-100" />)}</div>
        ) : upcoming.length === 0 ? (
          <EmptyState title="No upcoming stays" description="Confirmed check-ins for the next seven days will appear here." />
        ) : (
          <div className="divide-y divide-warm-100">
            {groups.filter((group) => group.stays.length > 0).map((group) => (
              <div key={group.title} className="px-4 py-2.5">
                <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-warm-600">{group.title}</h3>
                <ul className="space-y-1.5">
                  {group.stays.map((stay) => (
                    <li key={stay.booking_id} className="flex min-w-0 items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-warm-900">{stay.guest_name}</p>
                        <p className="truncate text-warm-600">{stay.hotel_name} · {formatDate(stay.check_in_date)}</p>
                      </div>
                      <span className="shrink-0 tabular-nums text-warm-800">{stay.total_nights} nights</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="Today's departures" icon={BedDouble} href="/bookings">
        {loading ? (
          <div className="space-y-2 p-4">{[1, 2].map((item) => <div key={item} className="h-10 animate-pulse rounded-lg bg-warm-100" />)}</div>
        ) : data?.todayDepartures.length ? (
          <ul className="divide-y divide-warm-100">
            {data.todayDepartures.map((stay) => (
              <li key={stay.booking_id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-medium text-warm-900">{stay.guest_name}</p>
                  <p className="truncate text-warm-600">{stay.hotel_name} · {stay.total_nights} nights</p>
                </div>
                <StatusBadge entity="booking" status={stay.booking_status} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No departures today" description="Checked-in guests due to check out today will appear here." />
        )}
      </Panel>

      <Panel title="Invoices" icon={CreditCard} href="/finance/invoices">
        {loading ? (
          <div className="space-y-2 p-4">{[1, 2, 3].map((item) => <div key={item} className="h-8 animate-pulse rounded-lg bg-warm-100" />)}</div>
        ) : data ? (
          <div className="space-y-3 p-4">
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div><p className="text-warm-600">Collected</p><p className="mt-0.5 font-semibold tabular-nums text-emerald-700">{formatCurrency(data.invoiceSummary.paidAmount)}</p></div>
              <div><p className="text-warm-600">Pending</p><p className="mt-0.5 font-semibold tabular-nums text-amber-700">{formatCurrency(data.invoiceSummary.pendingAmount)}</p></div>
              <div><p className="text-warm-600">Overdue</p><p className="mt-0.5 font-semibold tabular-nums text-rose-700">{formatCurrency(data.invoiceSummary.overdueAmount)}</p></div>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-[11px] text-warm-600">
                <span>Collection rate</span><span className="font-semibold tabular-nums text-warm-800">{data.invoiceSummary.collectionRate}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-warm-200">
                <div className="h-full rounded-full bg-emerald-500" style={{ width: `${data.invoiceSummary.collectionRate}%` }} />
              </div>
            </div>
            {data.invoices.length > 0 && (
              <ul className="divide-y divide-warm-100 border-t border-warm-200">
                {data.invoices.slice(0, 4).map((invoice) => (
                  <li key={invoice.invoice_id} className="flex items-center justify-between gap-3 py-2 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-warm-900">{invoice.invoice_no} · {invoice.guest_name}</p>
                      <p className="truncate text-warm-600">{invoice.hotel_name}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="tabular-nums text-warm-800">{formatCurrency(invoice.total_amount)}</span>
                      <StatusBadge entity="invoice" status={invoice.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : <EmptyState title="Invoice information unavailable" />}
      </Panel>

      <Panel title="Rooms needing attention" icon={Wrench} href="/maintenance">
        {loading ? (
          <div className="space-y-2 p-4">{[1, 2, 3].map((item) => <div key={item} className="h-9 animate-pulse rounded-lg bg-warm-100" />)}</div>
        ) : data?.attention.length ? (
          <ul className="divide-y divide-warm-100">
            {data.attention.slice(0, 7).map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-2 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-medium text-warm-900">{item.title}</p>
                  <p className="truncate text-warm-600">{item.detail} · {item.priority} priority</p>
                </div>
                <StatusBadge entity={item.entity} status={item.status} />
              </li>
            ))}
          </ul>
        ) : <EmptyState title="No rooms need attention" description="Rooms and open maintenance items will appear here." />}
      </Panel>

      <Panel title="Guests & loyalty" icon={Users} href="/guests">
        {loading ? (
          <div className="space-y-2 p-4">{[1, 2, 3].map((item) => <div key={item} className="h-9 animate-pulse rounded-lg bg-warm-100" />)}</div>
        ) : data?.guests.length ? (
          <>
            <div className="flex flex-wrap gap-1.5 px-4 pt-3">
              {Object.entries(data.guests.reduce<Record<string, number>>((tiers, guest) => {
                tiers[guest.loyalty_tier] = (tiers[guest.loyalty_tier] ?? 0) + 1
                return tiers
              }, {})).map(([tier, count]) => (
                <span key={tier} className="rounded-full bg-warm-100 px-2 py-1 text-[10px] font-medium text-warm-700">{tier}: {count}</span>
              ))}
            </div>
            <ul className="mt-2 divide-y divide-warm-100">
              {data.guests.slice(0, 5).map((guest) => (
                <li key={guest.guest_id} className="flex items-center justify-between px-4 py-2 text-xs">
                  <span className="truncate font-medium text-warm-900">{guest.name}</span>
                  <span className="ml-3 shrink-0 text-warm-600">{guest.loyalty_tier} · {guest.bookings} stays</span>
                </li>
              ))}
            </ul>
          </>
        ) : <EmptyState title="No guest activity yet" description="Recent guest stays will appear here." />}
      </Panel>

      <Panel title="New table requests" icon={UtensilsCrossed} href="/dining">
        {loading ? (
          <div className="space-y-2 p-4">{[1, 2, 3].map((item) => <div key={item} className="h-9 animate-pulse rounded-lg bg-warm-100" />)}</div>
        ) : data?.tableRequestError ? (
          <ErrorState message={data.tableRequestError} />
        ) : data?.tableRequests.length ? (
          <ul className="divide-y divide-warm-100">
            {data.tableRequests.map((request) => (
              <li key={request.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-medium text-warm-900">{request.firstName} {request.lastName} · {request.restaurant}</p>
                  <p className="truncate text-warm-600">{request.hotelName} · {formatDate(request.date)} at {request.time}</p>
                </div>
                <StatusBadge status={request.status} label="New" />
              </li>
            ))}
          </ul>
        ) : <EmptyState title="No new table requests" description="New dining requests will appear here." />}
      </Panel>

      <Panel title="Recent bookings" icon={CalendarDays} href="/bookings">
        {loading ? (
          <div className="space-y-2 p-4">{[1, 2, 3].map((item) => <div key={item} className="h-9 animate-pulse rounded-lg bg-warm-100" />)}</div>
        ) : data?.recentBookings.length ? (
          <ul className="divide-y divide-warm-100">
            {data.recentBookings.map((booking) => (
              <li key={booking.booking_id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-medium text-warm-900">{booking.guest_name}</p>
                  <p className="truncate text-warm-600">{booking.hotel_name} · {formatDate(booking.check_in_date)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="tabular-nums text-warm-800">{formatCurrency(booking.total_amount)}</span>
                  <StatusBadge status={booking.booking_status} />
                </div>
              </li>
            ))}
          </ul>
        ) : <EmptyState title="No recent bookings" description="New reservations will appear here." />}
      </Panel>
    </div>
  )
}
