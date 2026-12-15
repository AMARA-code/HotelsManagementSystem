import Link from 'next/link'
import { redirect } from 'next/navigation'
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  Crown,
  FileText,
  Hotel,
  ReceiptText,
  Star,
  Wallet,
} from 'lucide-react'
import PublicShell from '@/components/guest-portal/PublicShell'
import QuickReviewBox from '@/components/guest-portal/QuickReviewBox'
import LogoutButton from '@/components/guest-portal/LogoutButton'
import PaymentReferenceForm from '@/components/guest-portal/PaymentReferenceForm'
import { getGuestAccountSnapshot, getPublicHotels, getViewerContext } from '@/lib/supabase/guest-portal'
import { formatCurrency, formatDate } from '@/lib/utils/formatters'

type Relation<T> = T | T[] | null | undefined

type StayRow = {
  booking_id: number
  confirmation_no: string
  booking_status: string
  check_in_date: string
  check_out_date: string
  total_nights: number | null
  total_amount: number | string | null
  payment_method: string | null
  payment_status: string | null
  jazzcash_transaction_id: string | null
  hotels: Relation<{ hotel_name: string; city?: string | null }>
}

type InvoiceRow = {
  invoice_id: number
  invoice_no: string
  booking_id: number
  invoice_date: string
  total_amount: number | string
  paid_amount: number | string
  balance_due: number | string
  payment_method: string | null
  status: string
  hotels: Relation<{ hotel_name: string }>
  bookings: Relation<{
    check_in_date: string
    check_out_date: string
    payment_status: string | null
  }>
}

type LoyaltyMembership = {
  card_number: string
  total_points: number
  lifetime_points: number
  expiry_date: string | null
  enrolled_at: string
  tier_name: string
}

function firstRelation<T>(relation: Relation<T>): T | null {
  return Array.isArray(relation) ? relation[0] ?? null : relation ?? null
}

function initialsFor(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

function bookingStatusClass(status: string) {
  switch (status.toLowerCase()) {
    case 'confirmed':
    case 'checked_in':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700'
    case 'checked_out':
    case 'completed':
      return 'border-sky-200 bg-sky-50 text-sky-700'
    case 'cancelled':
      return 'border-rose-200 bg-rose-50 text-rose-700'
    default:
      return 'border-amber-200 bg-amber-50 text-amber-800'
  }
}

function invoiceStatus(invoice: InvoiceRow) {
  const balance = Number(invoice.balance_due) || 0
  const paid = Number(invoice.paid_amount) || 0
  const booking = firstRelation(invoice.bookings)
  if (invoice.status.toLowerCase() === 'cancelled') return 'Cancelled'
  if (booking?.payment_status === 'pending_verification') return 'Verification pending'
  if (balance <= 0 && paid > 0) return 'Paid'
  if (balance > 0 && paid > 0) return 'Partially paid'
  return balance > 0 ? 'Payment pending' : invoice.status.replaceAll('_', ' ')
}

function paymentStatusLabel(status: string | null) {
  if (status === 'completed' || status === 'verified') return 'Paid'
  if (status === 'pending_verification') return 'Verification pending'
  if (status === 'failed') return 'Payment failed'
  return 'Payment pending'
}

function paymentStatusClass(status: string | null) {
  if (status === 'completed' || status === 'verified') return 'border-emerald-200 bg-emerald-50 text-emerald-700'
  if (status === 'pending_verification') return 'border-violet-200 bg-violet-50 text-violet-700'
  if (status === 'failed') return 'border-rose-200 bg-rose-50 text-rose-700'
  return 'border-amber-200 bg-amber-50 text-amber-800'
}

export default async function MyAccountPage() {
  const [viewer, hotels] = await Promise.all([getViewerContext(), getPublicHotels()])

  if (!viewer.isAuthenticated || !viewer.userEmail) {
    redirect('/login?next=%2Fmy-account')
  }

  const account = await getGuestAccountSnapshot(viewer.userEmail)
  const bookings = account.bookings as StayRow[]
  const invoices = account.invoices as InvoiceRow[]
  const loyalty = account.loyalty as LoyaltyMembership | null
  const guestName = [account.guest?.first_name, account.guest?.last_name].filter(Boolean).join(' ')
  const emailName = viewer.userEmail.split('@')[0].replace(/[._-]/g, ' ')
  const displayName = guestName || emailName.replace(/\b\w/g, (letter) => letter.toUpperCase()) || 'Guest'
  const initials = initialsFor(displayName) || 'G'
  const today = new Date().toISOString().slice(0, 10)
  const upcomingBookings = bookings.filter((booking) =>
    !['cancelled', 'checked_out', 'completed'].includes(booking.booking_status.toLowerCase()) &&
    booking.check_in_date >= today
  ).length

  return (
    <PublicShell isAuthenticated={viewer.isAuthenticated} isStaff={viewer.isStaff}>
      <div className="min-h-screen bg-warm-50 px-4 py-8 sm:px-6 sm:py-12">
        <div className="mx-auto max-w-6xl space-y-6">
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-warm-900 via-[#49352b] to-[#805a3d] p-6 text-white shadow-card-lg sm:p-9">
            <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-gold-500/15 blur-3xl" />
            <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 font-display text-xl font-semibold text-white sm:h-16 sm:w-16">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/15 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-orange-100">
                    <Crown className="h-3.5 w-3.5" /> Guest account
                  </p>
                  <h1 className="truncate font-display text-3xl font-semibold text-white sm:text-4xl">{displayName}</h1>
                  <p className="mt-1 break-all text-sm text-white/70">{viewer.userEmail}</p>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-3">
                <Link
                  href="/book"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white shadow-brand transition hover:bg-primary-dark"
                >
                  Book a stay <ArrowRight className="h-4 w-4" />
                </Link>
                <LogoutButton className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-white/25 bg-white/10 px-4 text-sm font-semibold text-white transition hover:bg-white/15" />
              </div>
            </div>
          </section>

          <section aria-label="Account overview" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Completed stays', value: account.stats.totalVisits, icon: Hotel, tone: 'text-primary bg-orange-50' },
              { label: 'Upcoming bookings', value: upcomingBookings, icon: CalendarDays, tone: 'text-blue-700 bg-blue-50' },
              { label: 'Lifetime spend', value: formatCurrency(account.stats.totalSpend), icon: Wallet, tone: 'text-emerald-700 bg-emerald-50' },
              { label: 'Invoices', value: invoices.length, icon: ReceiptText, tone: 'text-violet-700 bg-violet-50' },
            ].map(({ label, value, icon: Icon, tone }) => (
              <div key={label} className="rounded-2xl border border-border bg-white p-5 shadow-card">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-warm-600">{label}</p>
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                </div>
                <p className="mt-3 font-display text-2xl font-semibold text-warm-900">{value}</p>
              </div>
            ))}
          </section>

          <section className="rounded-2xl border border-border bg-white p-5 shadow-card sm:p-7">
            <div className="mb-5 flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <Crown className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Rewards</p>
                <h2 className="font-display text-2xl font-semibold text-warm-900">Loyalty membership</h2>
                <p className="mt-1 text-sm text-warm-600">Your Grand Azure points and membership tier.</p>
              </div>
            </div>
            {loyalty ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Tier', value: loyalty.tier_name },
                  { label: 'Available points', value: Number(loyalty.total_points).toLocaleString() },
                  { label: 'Lifetime points', value: Number(loyalty.lifetime_points).toLocaleString() },
                  { label: 'Member card', value: loyalty.card_number || '—' },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl border border-border bg-warm-50 p-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-warm-600">{item.label}</p>
                    <p className="mt-1 break-words font-semibold capitalize text-warm-900">{item.value}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border bg-warm-50 px-4 py-5 text-sm text-warm-600">
                No loyalty membership is linked to your guest profile yet.
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-white p-5 shadow-card sm:p-7">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Your reservations</p>
                <h2 className="font-display text-2xl font-semibold text-warm-900">Bookings and stays</h2>
                <p className="mt-1 text-sm text-warm-600">Upcoming reservations and your completed stay history.</p>
              </div>
              <span className="rounded-full bg-warm-100 px-3 py-1 text-xs font-medium text-warm-700">
                {bookings.length} {bookings.length === 1 ? 'booking' : 'bookings'}
              </span>
            </div>
            {bookings.length ? (
              <div className="space-y-3">
                {bookings.map((booking) => {
                  const hotel = firstRelation(booking.hotels)
                  const status = booking.booking_status.replaceAll('_', ' ')
                  return (
                    <article key={booking.booking_id} className="flex flex-col gap-4 rounded-xl border border-border bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-primary">
                          <Hotel className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="truncate font-semibold text-warm-900">{hotel?.hotel_name ?? 'Grand Azure Hotel'}</h3>
                          <p className="mt-0.5 text-xs text-warm-600">
                            Confirmation {booking.confirmation_no} · {booking.total_nights ?? 0} nights
                          </p>
                          <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-warm-700">
                            <CalendarDays className="h-4 w-4 text-primary" />
                            {formatDate(booking.check_in_date)} – {formatDate(booking.check_out_date)}
                          </p>
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${paymentStatusClass(booking.payment_status)}`}>
                              {paymentStatusLabel(booking.payment_status)}
                            </span>
                            <span className="text-xs capitalize text-warm-600">
                              {booking.payment_method === 'pay_at_hotel'
                                ? 'Pay at hotel'
                                : booking.payment_method?.replaceAll('_', ' ') ?? 'Payment method not set'}
                            </span>
                          </div>
                          {booking.payment_status === 'pending_verification' && booking.jazzcash_transaction_id && (
                            <p className="mt-2 text-xs text-warm-600">
                              Reference submitted: <span className="font-mono font-medium text-warm-800">{booking.jazzcash_transaction_id}</span>
                            </p>
                          )}
                          {!['completed', 'verified'].includes(booking.payment_status ?? '') &&
                            booking.payment_status !== 'pending_verification' &&
                            !['cancelled', 'no_show'].includes(booking.booking_status.toLowerCase()) && (
                              <PaymentReferenceForm
                                bookingId={booking.booking_id}
                                amountLabel={formatCurrency(Number(booking.total_amount ?? 0))}
                              />
                            )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                        <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${bookingStatusClass(booking.booking_status)}`}>
                          {status}
                        </span>
                        <span className="font-semibold tabular-nums text-warm-900">
                          {formatCurrency(Number(booking.total_amount ?? 0))}
                        </span>
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border bg-warm-50 px-5 py-8 text-center">
                <Hotel className="mx-auto h-8 w-8 text-warm-400" />
                <p className="mt-3 font-medium text-warm-800">No bookings yet</p>
                <p className="mt-1 text-sm text-warm-600">Your reservations and stays will appear here.</p>
                <Link href="/book" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-dark">
                  Browse stays <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-white p-5 shadow-card sm:p-7">
            <div className="mb-5 flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <FileText className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Billing</p>
                <h2 className="font-display text-2xl font-semibold text-warm-900">Invoices</h2>
                <p className="mt-1 text-sm text-warm-600">Invoices for stays booked with your account.</p>
              </div>
            </div>
            {invoices.length ? (
              <div className="space-y-3">
                {invoices.map((invoice) => {
                  const hotel = firstRelation(invoice.hotels)
                  const booking = firstRelation(invoice.bookings)
                  const due = Number(invoice.balance_due) || 0
                  const status = invoiceStatus(invoice)
                  return (
                    <article key={invoice.invoice_id} className="grid gap-3 rounded-xl border border-border bg-white p-4 sm:grid-cols-[1.4fr_1fr_1fr_auto] sm:items-center sm:p-5">
                      <div className="min-w-0">
                        <p className="font-semibold text-warm-900">{invoice.invoice_no}</p>
                        <p className="mt-0.5 truncate text-xs text-warm-600">{hotel?.hotel_name ?? 'Grand Azure Hotel'}</p>
                      </div>
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wide text-warm-500">Stay</p>
                        <p className="mt-0.5 text-sm text-warm-800">
                          {booking?.check_in_date ? formatDate(booking.check_in_date) : formatDate(invoice.invoice_date)}
                          {booking?.check_out_date ? ` – ${formatDate(booking.check_out_date)}` : ''}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wide text-warm-500">Total / Due</p>
                        <p className="mt-0.5 text-sm font-semibold tabular-nums text-warm-900">
                          {formatCurrency(Number(invoice.total_amount))} / {formatCurrency(due)}
                        </p>
                      </div>
                      <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                        due <= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
                      }`}>
                        {due <= 0 ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock3 className="h-3.5 w-3.5" />}
                        {status}
                      </span>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border bg-warm-50 px-5 py-7 text-center">
                <CreditCard className="mx-auto h-7 w-7 text-warm-400" />
                <p className="mt-2 text-sm text-warm-600">No invoices are available for your stays yet.</p>
              </div>
            )}
          </section>

          <section id="write-review" className="rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50 to-white p-5 shadow-card sm:p-7">
            <div className="mb-5 flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-sm">
                <Star className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Guest feedback</p>
                <h2 className="font-display text-2xl font-semibold text-warm-900">Review your stay</h2>
                <p className="mt-1 text-sm text-warm-600">Share what you enjoyed with our team and future guests.</p>
              </div>
            </div>
            <QuickReviewBox hotels={hotels} />
          </section>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5 text-sm text-warm-600">
            <span>Member since {account.guest?.created_at ? formatDate(account.guest.created_at) : 'your account registration'}.</span>
            <Link href="/" className="font-medium text-primary hover:text-primary-dark">Return to Grand Azure</Link>
          </footer>
        </div>
      </div>
    </PublicShell>
  )
}
