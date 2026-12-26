'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarDays, CircleDollarSign, FileText, Search, X } from 'lucide-react'
import DataTable, { type DataTableColumn } from '@/components/shared/DataTable'
import EmptyState from '@/components/shared/EmptyState'
import ErrorState from '@/components/shared/ErrorState'
import FilterBar from '@/components/shared/FilterBar'
import PageHeader from '@/components/shared/PageHeader'
import StatCard from '@/components/shared/StatCard'
import StatusBadge from '@/components/shared/StatusBadge'
import { buildInvoiceData, generateInvoiceHTML, type InvoiceData } from '@/lib/invoice/generateInvoice'
import { useAdminBranch } from '@/lib/hooks/useAdminBranch'
import { createClient } from '@/lib/supabase/client'
import { formatCurrency, formatDate } from '@/lib/utils/formatters'

type Relation<T> = T | T[] | null | undefined

type InvoiceRecord = {
  invoice_id: number
  invoice_no: string
  booking_id: number
  hotel_id: number
  guest_id: number
  invoice_date: string
  subtotal: number | string
  discount_amount: number | string | null
  tax_rate: number | string
  tax_amount: number | string
  total_amount: number | string
  paid_amount: number | string
  balance_due: number | string
  payment_method: string | null
  status: string
  guests: Relation<{ first_name: string; last_name: string; email: string; phone: string }>
  hotels: Relation<{ hotel_name: string }>
  bookings: Relation<{ check_out_date: string; payment_status?: string | null }>
}

type InvoiceRow = {
  invoice_id: number
  invoice_no: string
  booking_id: number
  hotel_id: number
  guest_id: number
  invoice_date: string
  total_amount: number
  paid_amount: number
  balance_due: number
  payment_method: string | null
  status: string
  checkoutDate: string | null
  guestName: string
  guestEmail: string
  hotelName: string
  source: InvoiceRecord
}

type BookingDetail = {
  booking_id: number
  confirmation_no: string
  check_in_date: string
  check_out_date: string
  total_nights: number
  total_amount: number | string
  tax_amount: number | string
  adults: number
  children: number
  discount_amount: number | string | null
  discount_applied: boolean
  advance_payment_amount: number | string | null
  payment_method: string | null
  payment_status: string | null
  created_at: string
  guests: Relation<{ first_name: string; last_name: string; email: string; phone: string }>
  hotels: Relation<{ hotel_name: string; address_line1: string; city: string; phone: string; email: string }>
  room_rate_plans: Relation<{ plan_name: string }>
  booking_rooms: Array<{ room_types: Relation<{ type_name: string }> }>
}

function one<T>(relation: Relation<T>) {
  return Array.isArray(relation) ? relation[0] ?? null : relation ?? null
}

function value(value: number | string | null | undefined) {
  const parsed = Number(value ?? 0)
  return Number.isFinite(parsed) ? parsed : 0
}

function effectiveStatus(invoice: InvoiceRecord, checkoutDate: string | null, today: string) {
  const balance = value(invoice.balance_due)
  const paid = value(invoice.paid_amount)
  const booking = one(invoice.bookings)
  if (booking?.payment_status === 'pending_verification') return 'sent'
  if (invoice.status === 'cancelled') return 'cancelled'
  if (balance <= 0 && paid > 0) return 'paid'
  if (balance > 0 && checkoutDate && checkoutDate < today) return 'overdue'
  if (balance > 0 && paid > 0) return 'partially_paid'
  if (invoice.status === 'issued') return 'sent'
  if (invoice.status === 'void') return 'cancelled'
  return invoice.status || 'draft'
}

function todayString() {
  const today = new Date()
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
}

export default function InvoicesPage() {
  const { selectedBranchId, selectedHotelId, selectedBranchName, loading: branchLoading, error: branchError } = useAdminBranch()
  const [loadVersion, setLoadVersion] = useState(0)
  const [result, setResult] = useState<{
    hotelId: number | null
    version: number
    records: InvoiceRow[]
    error: string | null
  } | null>(null)
  const [status, setStatus] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<InvoiceRow | null>(null)
  const [preview, setPreview] = useState<InvoiceData | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState<string | null>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)

  useEffect(() => {
    if (branchLoading || branchError || selectedBranchId === null) return
    let active = true
    async function fetchInvoices() {
      try {
        const supabase = createClient()
        let query = supabase
          .from('invoices')
          .select(`
            invoice_id, invoice_no, booking_id, hotel_id, guest_id, invoice_date,
            subtotal, discount_amount, tax_rate, tax_amount, total_amount,
            paid_amount, balance_due, payment_method, status,
            guests(first_name, last_name, email, phone),
            hotels(hotel_name),
            bookings(check_out_date, payment_status)
          `)
          .order('invoice_date', { ascending: false })
        if (selectedHotelId !== null) query = query.eq('hotel_id', selectedHotelId)

        const { data, error: queryError } = await query
        if (queryError) throw queryError
        const today = todayString()
        const rows = ((data ?? []) as InvoiceRecord[]).map((invoice): InvoiceRow => {
          const guest = one(invoice.guests)
          const hotel = one(invoice.hotels)
          const booking = one(invoice.bookings)
          const checkoutDate = booking?.check_out_date ?? null
          return {
            invoice_id: invoice.invoice_id,
            invoice_no: invoice.invoice_no,
            booking_id: invoice.booking_id,
            hotel_id: invoice.hotel_id,
            guest_id: invoice.guest_id,
            invoice_date: invoice.invoice_date,
            total_amount: value(invoice.total_amount),
            paid_amount: value(invoice.paid_amount),
            balance_due: value(invoice.balance_due),
            payment_method: invoice.payment_method,
            status: effectiveStatus(invoice, checkoutDate, today),
            checkoutDate,
            guestName: [guest?.first_name, guest?.last_name].filter(Boolean).join(' ') || 'Guest',
            guestEmail: guest?.email ?? '',
            hotelName: hotel?.hotel_name ?? 'Hotel',
            source: invoice,
          }
        })
        if (active) setResult({ hotelId: selectedHotelId, version: loadVersion, records: rows, error: null })
      } catch (loadError) {
        console.error('Invoices page query failed:', loadError)
        if (active) setResult({
          hotelId: selectedHotelId,
          version: loadVersion,
          records: [],
          error: 'Invoices could not be loaded.',
        })
      }
    }

    void fetchInvoices()
    return () => {
      active = false
    }
  }, [branchError, branchLoading, loadVersion, selectedBranchId, selectedHotelId])

  const hasCurrentResult = result?.hotelId === selectedHotelId && result.version === loadVersion
  const records = useMemo(
    () => hasCurrentResult ? result?.records ?? [] : [],
    [hasCurrentResult, result]
  )
  const loading = branchLoading || (selectedBranchId !== null && !branchError && !hasCurrentResult)
  const error = hasCurrentResult ? result?.error ?? null : null

  const filtered = useMemo(() => records.filter((invoice) => {
    const matchesStatus = status === 'all' || invoice.status === status
    const matchesFrom = !dateFrom || invoice.invoice_date >= dateFrom
    const matchesTo = !dateTo || invoice.invoice_date <= dateTo
    const needle = search.trim().toLowerCase()
    const matchesSearch = !needle ||
      invoice.invoice_no.toLowerCase().includes(needle) ||
      invoice.guestName.toLowerCase().includes(needle) ||
      invoice.guestEmail.toLowerCase().includes(needle) ||
      invoice.hotelName.toLowerCase().includes(needle)
    return matchesStatus && matchesFrom && matchesTo && matchesSearch
  }), [dateFrom, dateTo, records, search, status])

  const totals = useMemo(() => {
    const included = records.filter((invoice) => invoice.status !== 'cancelled')
    const total = included.reduce((sum, invoice) => sum + invoice.total_amount, 0)
    const paid = included.reduce((sum, invoice) => sum + invoice.paid_amount, 0)
    return {
      total,
      paid,
      pending: included.filter((invoice) => invoice.status === 'sent' || invoice.status === 'partially_paid')
        .reduce((sum, invoice) => sum + invoice.balance_due, 0),
      overdue: included.filter((invoice) => invoice.status === 'overdue')
        .reduce((sum, invoice) => sum + invoice.balance_due, 0),
      collectionRate: total > 0 ? Math.round((paid / total) * 100) : 0,
    }
  }, [records])

  const openInvoice = async (invoice: InvoiceRow) => {
    setSelected(invoice)
    setPreview(null)
    setPreviewError(null)
    setPreviewLoading(true)
    try {
      const supabase = createClient()
      const { data, error: bookingError } = await supabase
        .from('bookings')
        .select(`
          booking_id, confirmation_no, check_in_date, check_out_date, total_nights,
          total_amount, tax_amount, adults, children, discount_amount,
          discount_applied, advance_payment_amount, payment_method,
          payment_status, created_at,
          guests(first_name, last_name, email, phone),
          hotels(hotel_name, address_line1, city, phone, email),
          room_rate_plans(plan_name),
          booking_rooms(room_types(type_name))
        `)
        .eq('booking_id', invoice.booking_id)
        .single()
      if (bookingError) throw bookingError
      const booking = data as BookingDetail
      const guest = one(booking.guests)
      const hotel = one(booking.hotels)
      if (!guest || !hotel) throw new Error('Booking contact details are incomplete.')

      const base = buildInvoiceData({
        booking: {
          booking_id: booking.booking_id,
          confirmation_no: booking.confirmation_no,
          check_in_date: booking.check_in_date,
          check_out_date: booking.check_out_date,
          total_nights: booking.total_nights,
          total_amount: value(invoice.source.total_amount),
          tax_amount: value(invoice.source.tax_amount),
          adults: booking.adults,
          children: booking.children,
          discount_amount: booking.discount_amount === null ? null : value(booking.discount_amount),
          discount_applied: booking.discount_applied,
          advance_payment_amount: booking.advance_payment_amount === null
            ? null
            : value(booking.advance_payment_amount),
          payment_method: invoice.payment_method ?? booking.payment_method,
          created_at: booking.created_at,
        },
        guest,
        hotel,
        roomTypeName: one(booking.booking_rooms[0]?.room_types)?.type_name
          ?? one(booking.room_rate_plans)?.plan_name
          ?? 'Accommodation',
        invoiceNo: invoice.invoice_no,
      })
      const paid = booking.payment_status === 'pending_verification'
        ? 0
        : invoice.paid_amount
      const status = paid >= invoice.total_amount
        ? 'paid'
        : paid > 0
          ? 'partially_paid'
          : 'pending'
      setPreview({
        ...base,
        invoiceDate: formatDate(invoice.invoice_date),
        totalAmount: invoice.total_amount,
        paidAmount: paid,
        balanceDue: Math.max(0, invoice.total_amount - paid),
        paymentStatus: status,
        logoUrl: `${process.env.NEXT_PUBLIC_SITE_URL || window.location.origin}/grand-azure-logo-premium.svg`,
      })
    } catch (loadError) {
      console.error('Invoice preview query failed:', loadError)
      setPreviewError('The invoice preview could not be generated.')
    } finally {
      setPreviewLoading(false)
    }
  }

  const columns: DataTableColumn<InvoiceRow>[] = [
    { id: 'invoice', header: 'Invoice', cell: (invoice) => <span className="font-semibold text-warm-900">{invoice.invoice_no}</span> },
    { id: 'guest', header: 'Guest', cell: (invoice) => <div><p className="font-medium">{invoice.guestName}</p><p className="text-[11px] text-warm-600">{invoice.guestEmail}</p></div> },
    { id: 'branch', header: 'Branch', cell: (invoice) => invoice.hotelName },
    { id: 'date', header: 'Date', cell: (invoice) => formatDate(invoice.invoice_date) },
    { id: 'total', header: 'Total', cell: (invoice) => <span className="font-semibold tabular-nums">{formatCurrency(invoice.total_amount)}</span> },
    { id: 'paid', header: 'Paid', cell: (invoice) => <span className="tabular-nums">{formatCurrency(invoice.paid_amount)}</span> },
    { id: 'balance', header: 'Balance due', cell: (invoice) => <span className="tabular-nums">{formatCurrency(invoice.balance_due)}</span> },
    { id: 'status', header: 'Status', cell: (invoice) => <StatusBadge entity="invoice" status={invoice.status} /> },
    { id: 'actions', header: '', className: 'text-right', cell: (invoice) => <button type="button" onClick={() => void openInvoice(invoice)} className="rounded-md border border-warm-300 px-2.5 py-1 text-xs font-medium text-warm-800 hover:bg-warm-50">Preview</button> },
  ]

  const previewHtml = preview ? generateInvoiceHTML(preview) : ''

  return (
    <div className="space-y-4">
      <PageHeader title="Invoices" description={`Review collections and balances · ${selectedBranchName}`} eyebrow="Finance" />

      {branchError && <ErrorState message={branchError} />}
      {error && <ErrorState message={error} onRetry={() => setLoadVersion((version) => version + 1)} />}

      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Invoice total" value={formatCurrency(totals.total)} subtitle="Excludes cancelled invoices" icon={FileText} iconColor="text-sky-700" iconBg="bg-sky-50" accent="azure" />
        <StatCard title="Collected" value={formatCurrency(totals.paid)} subtitle={`${totals.collectionRate}% collection rate`} icon={CircleDollarSign} iconColor="text-emerald-700" iconBg="bg-emerald-50" accent="emerald" />
        <StatCard title="Pending" value={formatCurrency(totals.pending)} subtitle="Open balances not yet overdue" icon={CalendarDays} iconColor="text-amber-700" iconBg="bg-amber-50" accent="gold" />
        <StatCard title="Overdue" value={formatCurrency(totals.overdue)} subtitle="Balance after guest checkout" icon={CircleDollarSign} iconColor="text-rose-700" iconBg="bg-rose-50" accent="rose" />
      </div>

      <FilterBar>
        <label className="flex items-center gap-2 rounded-md border border-warm-300 px-2.5 py-1.5 text-xs text-warm-600">
          <Search className="h-3.5 w-3.5" />
          <span className="sr-only">Search invoices</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Invoice, guest, email…" className="w-44 bg-transparent text-xs text-warm-900 outline-none" />
        </label>
        <label className="text-xs text-warm-600">
          <span className="sr-only">Filter by invoice status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-md border border-warm-300 bg-white px-2.5 py-1.5 text-xs text-warm-900">
            <option value="all">All statuses</option>
            <option value="paid">Paid</option>
            <option value="partially_paid">Partially paid</option>
            <option value="sent">Pending</option>
            <option value="overdue">Overdue</option>
            <option value="draft">Draft</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </label>
        <label className="text-xs text-warm-600">
          <span className="sr-only">Invoice date from</span>
          <input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} className="rounded-md border border-warm-300 px-2 py-1.5 text-xs text-warm-900" />
        </label>
        <label className="text-xs text-warm-600">
          <span className="sr-only">Invoice date to</span>
          <input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} className="rounded-md border border-warm-300 px-2 py-1.5 text-xs text-warm-900" />
        </label>
        {(search || status !== 'all' || dateFrom || dateTo) && (
          <button type="button" onClick={() => { setSearch(''); setStatus('all'); setDateFrom(''); setDateTo('') }} className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs text-warm-700 hover:bg-warm-100">
            <X className="h-3 w-3" /> Clear filters
          </button>
        )}
      </FilterBar>

      <section className="dashboard-card overflow-hidden rounded-xl">
        <header className="border-b border-warm-200 px-4 py-3">
          <h2 className="text-sm font-semibold text-warm-900">Invoice register</h2>
          <p className="mt-0.5 text-xs text-warm-600">{filtered.length} invoice{filtered.length === 1 ? '' : 's'} · {selectedBranchName}</p>
        </header>
        <DataTable
          columns={columns}
          rows={filtered}
          getRowKey={(invoice) => invoice.invoice_id}
          loading={loading || branchLoading}
          error={error}
          emptyTitle="No invoices found"
          emptyDescription="Invoices matching these filters will appear here."
          minWidth="980px"
        />
      </section>

      {selected && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100] flex justify-end bg-slate-950/40" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelected(null)
        }}>
          <aside className="flex h-full w-full max-w-3xl flex-col bg-white shadow-2xl" aria-label="Invoice detail drawer">
            <header className="flex items-center justify-between border-b border-warm-200 px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold text-warm-900">{selected.invoice_no}</h2>
                <p className="text-xs text-warm-600">{selected.guestName} · {selected.hotelName}</p>
              </div>
              <div className="flex items-center gap-2">
                {preview && <StatusBadge entity="invoice" status={preview.paymentStatus === 'pending' ? selected.status : preview.paymentStatus} />}
                <button type="button" onClick={() => setSelected(null)} aria-label="Close invoice preview" className="rounded-md p-2 text-warm-600 hover:bg-warm-100"><X className="h-4 w-4" /></button>
              </div>
            </header>
            <div className="grid grid-cols-3 gap-2 border-b border-warm-200 px-4 py-3 text-xs">
              <div><p className="text-warm-600">Total</p><p className="mt-0.5 font-semibold tabular-nums">{formatCurrency(selected.total_amount)}</p></div>
              <div><p className="text-warm-600">Paid</p><p className="mt-0.5 font-semibold tabular-nums text-emerald-700">{formatCurrency(selected.paid_amount)}</p></div>
              <div><p className="text-warm-600">Balance due</p><p className="mt-0.5 font-semibold tabular-nums text-rose-700">{formatCurrency(selected.balance_due)}</p></div>
            </div>
            <div className="min-h-0 flex-1 bg-warm-100 p-3">
              {previewLoading ? (
                <div className="h-full animate-pulse rounded-lg bg-white" />
              ) : previewError ? (
                <ErrorState message={previewError} />
              ) : previewHtml ? (
                <iframe ref={iframeRef} title={`Invoice ${selected.invoice_no} preview`} srcDoc={previewHtml} sandbox="allow-modals" className="h-full min-h-[500px] w-full rounded-lg border border-warm-200 bg-white" />
              ) : (
                <EmptyState title="Invoice preview unavailable" />
              )}
            </div>
            <footer className="flex justify-end gap-2 border-t border-warm-200 px-4 py-3">
              <button type="button" onClick={() => iframeRef.current?.contentWindow?.print()} disabled={!preview} className="rounded-md border border-warm-300 px-3 py-1.5 text-xs font-medium text-warm-800 disabled:opacity-50">Print invoice</button>
              <button type="button" onClick={() => setSelected(null)} className="rounded-md bg-warm-900 px-3 py-1.5 text-xs font-medium text-white">Close</button>
            </footer>
          </aside>
        </div>,
        document.body
      )}
    </div>
  )
}
