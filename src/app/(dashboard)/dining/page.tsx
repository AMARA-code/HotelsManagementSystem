'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  CalendarDays,
  Check,
  Clock3,
  Download,
  Edit3,
  FileText,
  ImagePlus,
  Mail,
  Phone,
  Plus,
  Save,
  Search,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAdminBranch } from '@/lib/hooks/useAdminBranch'
import type { TableReservation } from '@/lib/guest-forms/store'

type RestaurantRow = {
  restaurant_id: number
  hotel_id: number
  restaurant_name: string
  cuisine_type: string | null
  description: string | null
  images: string[] | null
  phone: string | null
  email: string | null
  open_time: string | null
  close_time: string | null
  opening_hours: { display?: string } | string | null
  menu_url: string | null
  menu_file_name: string | null
  accepts_bookings: boolean
  display_order: number
  is_active: boolean
}

type Reservation = TableReservation & {
  reservationDate?: string
  reservationTime?: string
}

type RestaurantForm = {
  restaurantId: number | null
  hotelId: number | null
  restaurantName: string
  cuisineType: string
  description: string
  phone: string
  email: string
  openingHours: string
  images: string[]
  menuUrl: string
  menuFileName: string
  acceptsBookings: boolean
  displayOrder: number
  isActive: boolean
}

const EMPTY_FORM: RestaurantForm = {
  restaurantId: null,
  hotelId: null,
  restaurantName: '',
  cuisineType: '',
  description: '',
  phone: '',
  email: '',
  openingHours: '',
  images: [],
  menuUrl: '',
  menuFileName: '',
  acceptsBookings: true,
  displayOrder: 0,
  isActive: true,
}

const STATUS_OPTIONS = ['pending', 'confirmed', 'declined', 'completed', 'no_show'] as const
type ReservationStatus = typeof STATUS_OPTIONS[number]
const STATUS_LABELS: Record<ReservationStatus, string> = {
  pending: 'Received',
  confirmed: 'Confirmed',
  declined: 'Declined',
  completed: 'Completed',
  no_show: 'No-show',
}

function statusStyle(status: string) {
  if (status === 'confirmed') return 'bg-emerald-50 text-emerald-700'
  if (status === 'declined' || status === 'cancelled' || status === 'no_show') return 'bg-rose-50 text-rose-700'
  if (status === 'completed') return 'bg-sky-50 text-sky-700'
  return 'bg-amber-50 text-amber-700'
}

function openingHoursText(value: RestaurantRow['opening_hours'], openTime: string | null, closeTime: string | null) {
  if (typeof value === 'string') return value
  if (value?.display) return value.display
  if (openTime || closeTime) return `${openTime ?? 'Opening time unset'} – ${closeTime ?? 'Closing time unset'}`
  return ''
}

function errorMessage(payload: { error?: string }, fallback: string) {
  return payload.error || fallback
}

export default function DiningAdminPage() {
  const { hotels, selectedBranchId, selectedHotelId, selectedBranchName, loading: branchesLoading } = useAdminBranch()
  const [activeTab, setActiveTab] = useState<'reservations' | 'restaurants' | 'settings'>('reservations')
  const [restaurants, setRestaurants] = useState<RestaurantRow[]>([])
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [branchIntro, setBranchIntro] = useState('')
  const [notificationEmail, setNotificationEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [savingSettings, setSavingSettings] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('')
  const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null)
  const [busyReservation, setBusyReservation] = useState('')
  const [form, setForm] = useState<RestaurantForm | null>(null)
  const [savingRestaurant, setSavingRestaurant] = useState(false)
  const [uploading, setUploading] = useState(false)
  const imageInput = useRef<HTMLInputElement>(null)
  const menuInput = useRef<HTMLInputElement>(null)

  const branchParam = selectedBranchId === 'all'
    ? 'all'
    : selectedHotelId
      ? String(selectedHotelId)
      : ''

  const loadData = useCallback(async () => {
    if (branchesLoading || !branchParam) return
    setLoading(true)
    setError('')
    try {
      const [restaurantResponse, reservationResponse] = await Promise.all([
        fetch(`/api/dining/restaurants?hotelId=${encodeURIComponent(branchParam)}`, { cache: 'no-store' }),
        fetch(`/api/dining/reservations?hotelId=${encodeURIComponent(branchParam)}`, { cache: 'no-store' }),
      ])
      const [restaurantPayload, reservationPayload] = await Promise.all([
        restaurantResponse.json(),
        reservationResponse.json(),
      ]) as [
        { restaurants?: RestaurantRow[]; error?: string },
        { tables?: Reservation[]; error?: string },
      ]
      if (!restaurantResponse.ok) throw new Error(errorMessage(restaurantPayload, 'Restaurants could not be loaded.'))
      if (!reservationResponse.ok) throw new Error(errorMessage(reservationPayload, 'Reservations could not be loaded.'))
      setRestaurants(restaurantPayload.restaurants ?? [])
      setReservations(reservationPayload.tables ?? [])

      if (selectedHotelId) {
        const settingsResponse = await fetch(`/api/dining/settings?hotelId=${selectedHotelId}`, { cache: 'no-store' })
        const settingsPayload = await settingsResponse.json() as {
          settings?: { dining_intro?: string | null; reservation_notification_email?: string | null }
          error?: string
        }
        if (!settingsResponse.ok) throw new Error(errorMessage(settingsPayload, 'Branch dining settings could not be loaded.'))
        setBranchIntro(settingsPayload.settings?.dining_intro ?? '')
        setNotificationEmail(settingsPayload.settings?.reservation_notification_email ?? '')
      } else {
        setBranchIntro('')
        setNotificationEmail('')
      }
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : 'Dining data could not be loaded.'
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [branchParam, branchesLoading, selectedHotelId])

  useEffect(() => {
    void Promise.resolve().then(loadData)
  }, [loadData])

  const visibleReservations = useMemo(() => {
    const query = search.trim().toLowerCase()
    return reservations.filter((reservation) => {
      const status = reservation.status === 'cancelled' ? 'declined' : reservation.status
      const matchesStatus = statusFilter === 'all' || status === statusFilter
      const date = reservation.reservationDate ?? reservation.date
      const matchesDate = !dateFilter || date === dateFilter
      const matchesSearch = !query || [
        reservation.firstName,
        reservation.lastName,
        reservation.email,
        reservation.restaurant,
        reservation.id,
      ].some((value) => value.toLowerCase().includes(query))
      return matchesStatus && matchesDate && matchesSearch
    })
  }, [dateFilter, reservations, search, statusFilter])

  function startCreate() {
    setForm({ ...EMPTY_FORM, hotelId: selectedHotelId })
  }

  function startEdit(restaurant: RestaurantRow) {
    setForm({
      restaurantId: restaurant.restaurant_id,
      hotelId: restaurant.hotel_id,
      restaurantName: restaurant.restaurant_name,
      cuisineType: restaurant.cuisine_type ?? '',
      description: restaurant.description ?? '',
      phone: restaurant.phone ?? '',
      email: restaurant.email ?? '',
      openingHours: openingHoursText(restaurant.opening_hours, restaurant.open_time, restaurant.close_time),
      images: restaurant.images ?? [],
      menuUrl: restaurant.menu_url ?? '',
      menuFileName: restaurant.menu_file_name ?? '',
      acceptsBookings: restaurant.accepts_bookings,
      displayOrder: restaurant.display_order,
      isActive: restaurant.is_active,
    })
  }

  async function uploadFiles(files: FileList | null, kind: 'image' | 'menu') {
    if (!form?.hotelId || !files?.length) {
      if (!form?.hotelId) toast.error('Choose a hotel branch before uploading.')
      return
    }
    setUploading(true)
    try {
      const uploaded: { url: string; fileName: string }[] = []
      for (const file of Array.from(files)) {
        const data = new FormData()
        data.set('hotelId', String(form.hotelId))
        data.set('kind', kind)
        data.set('file', file)
        const response = await fetch('/api/dining/uploads', { method: 'POST', body: data })
        const payload = await response.json() as { file?: { url: string; fileName: string }; error?: string }
        if (!response.ok || !payload.file) {
          throw new Error(errorMessage(payload, 'The upload failed.'))
        }
        uploaded.push(payload.file)
      }
      if (kind === 'image') {
        setForm((current) => current ? { ...current, images: [...current.images, ...uploaded.map((file) => file.url)].slice(0, 12) } : current)
        toast.success(`${uploaded.length} photo${uploaded.length === 1 ? '' : 's'} uploaded.`)
      } else {
        setForm((current) => current ? {
          ...current,
          menuUrl: uploaded[0].url,
          menuFileName: uploaded[0].fileName,
        } : current)
        toast.success('Menu document uploaded.')
      }
    } catch (uploadError) {
      toast.error(uploadError instanceof Error ? uploadError.message : 'The upload failed.')
    } finally {
      setUploading(false)
      if (imageInput.current) imageInput.current.value = ''
      if (menuInput.current) menuInput.current.value = ''
    }
  }

  async function saveRestaurant(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form) return
    if (!form.hotelId) {
      toast.error('Select a hotel branch.')
      return
    }
    if (form.images.length < 2) {
      toast.error('Add at least two restaurant photos before saving.')
      return
    }
    setSavingRestaurant(true)
    try {
      const response = await fetch('/api/dining/restaurants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hotelId: form.hotelId,
          restaurantId: form.restaurantId,
          restaurantName: form.restaurantName,
          cuisineType: form.cuisineType,
          description: form.description,
          phone: form.phone,
          email: form.email,
          openingHours: { display: form.openingHours.trim() },
          images: form.images,
          menuUrl: form.menuUrl || null,
          menuFileName: form.menuFileName || null,
          acceptsBookings: form.acceptsBookings,
          displayOrder: Number(form.displayOrder),
          isActive: form.isActive,
        }),
      })
      const payload = await response.json() as { error?: string }
      if (!response.ok) throw new Error(errorMessage(payload, 'Restaurant could not be saved.'))
      setForm(null)
      await loadData()
      toast.success('Restaurant saved.')
    } catch (saveError) {
      toast.error(saveError instanceof Error ? saveError.message : 'Restaurant could not be saved.')
    } finally {
      setSavingRestaurant(false)
    }
  }

  async function changeStatus(reservation: Reservation, status: ReservationStatus) {
    setBusyReservation(reservation.id)
    try {
      const response = await fetch('/api/dining/reservations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: reservation.id,
          status,
          hotelId: selectedHotelId ?? 'all',
        }),
      })
      const payload = await response.json() as { error?: string; emailWarning?: string }
      if (!response.ok) throw new Error(errorMessage(payload, 'Reservation could not be updated.'))
      toast.success(payload.emailWarning ? `Status saved. ${payload.emailWarning}` : `Reservation ${STATUS_LABELS[status].toLowerCase()}.`)
      setSelectedReservation(null)
      await loadData()
    } catch (updateError) {
      toast.error(updateError instanceof Error ? updateError.message : 'Reservation could not be updated.')
    } finally {
      setBusyReservation('')
    }
  }

  async function saveBranchSettings(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedHotelId) {
      toast.error('Choose one hotel branch to edit its dining settings.')
      return
    }
    setSavingSettings(true)
    try {
      const response = await fetch('/api/dining/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hotelId: selectedHotelId,
          diningIntro: branchIntro,
          reservationNotificationEmail: notificationEmail,
        }),
      })
      const payload = await response.json() as { error?: string }
      if (!response.ok) throw new Error(errorMessage(payload, 'Branch settings could not be saved.'))
      toast.success('Dining settings saved.')
    } catch (saveError) {
      toast.error(saveError instanceof Error ? saveError.message : 'Branch settings could not be saved.')
    } finally {
      setSavingSettings(false)
    }
  }

  const pendingCount = reservations.filter((reservation) => reservation.status === 'pending').length

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
            <UtensilsCrossed className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-800">Guest dining</p>
            <h1 className="mt-1 font-display text-3xl text-slate-900">Dining</h1>
            <p className="mt-1 text-sm text-slate-600">{selectedBranchName} · reservations and restaurant details</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm">
            {pendingCount} awaiting review
          </span>
          {activeTab === 'restaurants' && (
            <button type="button" onClick={startCreate} disabled={!selectedHotelId} className="btn-primary inline-flex items-center gap-2 disabled:opacity-50">
              <Plus className="h-4 w-4" /> Add restaurant
            </button>
          )}
        </div>
      </header>

      <nav className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1" aria-label="Dining management">
        {([
          ['reservations', 'Reservations'],
          ['restaurants', 'Restaurants'],
          ['settings', 'Branch settings'],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`shrink-0 rounded-lg px-4 py-2.5 text-sm font-medium transition ${activeTab === id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            {label}
          </button>
        ))}
      </nav>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <span>{error}</span>
          <button type="button" onClick={() => void loadData()} className="font-semibold underline">Retry</button>
        </div>
      )}

      {activeTab === 'reservations' && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Table reservations</h2>
              <p className="mt-1 text-sm text-slate-500">{visibleReservations.length} matching requests</p>
            </div>
            <div className="grid gap-2 sm:grid-cols-[minmax(190px,1fr)_150px_160px]">
              <label className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Guest, restaurant, reference" className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-amber-500" />
              </label>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-10 rounded-lg border border-slate-200 px-3 text-sm">
                <option value="all">All statuses</option>
                {STATUS_OPTIONS.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}
              </select>
              <input aria-label="Filter by reservation date" type="date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} className="h-10 rounded-lg border border-slate-200 px-3 text-sm" />
            </div>
          </div>
          {loading ? (
            <div className="space-y-3 p-5">
              {[0, 1, 2, 3].map((item) => <div key={item} className="h-12 animate-pulse rounded-lg bg-slate-100" />)}
            </div>
          ) : visibleReservations.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Guest</th>
                    <th className="px-5 py-3 font-semibold">Restaurant</th>
                    <th className="px-5 py-3 font-semibold">Date &amp; time</th>
                    <th className="px-5 py-3 font-semibold">Party</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold"><span className="sr-only">Open details</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleReservations.map((reservation) => (
                    <tr key={reservation.id} onClick={() => setSelectedReservation(reservation)} className="cursor-pointer hover:bg-amber-50/40">
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-900">{reservation.firstName} {reservation.lastName}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{reservation.email}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">{reservation.restaurant}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{reservation.hotelName}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-slate-800">{reservation.reservationDate ?? reservation.date}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{reservation.reservationTime ?? reservation.time} · {reservation.mealTime}</p>
                      </td>
                      <td className="px-5 py-4 text-slate-700">{reservation.guests}</td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle(reservation.status)}`}>
                          {STATUS_LABELS[(reservation.status === 'cancelled' ? 'declined' : reservation.status) as ReservationStatus] ?? reservation.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right text-amber-800">Details&nbsp;→</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-5 py-16 text-center">
              <CalendarDays className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-3 font-medium text-slate-800">No reservations match these filters</p>
              <p className="mt-1 text-sm text-slate-500">New guest table requests will appear here.</p>
            </div>
          )}
        </section>
      )}

      {activeTab === 'restaurants' && (
        <section>
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Restaurants and lounges</h2>
              <p className="mt-1 text-sm text-slate-500">Guest-facing profiles, photos, menus and booking availability.</p>
            </div>
            {selectedBranchId === 'all' && <p className="text-xs text-slate-500">Choose one branch in the header to add a restaurant.</p>}
          </div>
          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2].map((item) => <div key={item} className="h-64 animate-pulse rounded-2xl bg-slate-100" />)}
            </div>
          ) : restaurants.length ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {restaurants.map((restaurant) => (
                <article key={restaurant.restaurant_id} className={`overflow-hidden rounded-2xl border bg-white shadow-sm ${restaurant.is_active ? 'border-slate-200' : 'border-slate-300 opacity-75'}`}>
                  <div className="grid h-36 grid-cols-2 gap-1 bg-slate-100">
                    {(restaurant.images ?? []).slice(0, 2).map((image) => (
                      // Uploaded image URLs are validated by the dining upload endpoint.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={image} src={image} alt="" className="h-full w-full object-cover" />
                    ))}
                    {(restaurant.images ?? []).length < 2 && <div className="col-span-2 flex items-center justify-center text-sm text-slate-400">Add at least two photos</div>}
                  </div>
                  <div className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-xl text-slate-900">{restaurant.restaurant_name}</h3>
                        <p className="mt-0.5 text-sm text-amber-800">{restaurant.cuisine_type || 'Dining'}</p>
                      </div>
                      <span className={`rounded-full px-2 py-1 text-xs font-semibold ${restaurant.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                        {restaurant.is_active ? 'Published' : 'Archived'}
                      </span>
                    </div>
                    <p className="line-clamp-2 min-h-10 text-sm leading-5 text-slate-600">{restaurant.description || 'No description provided.'}</p>
                    <div className="space-y-1 text-xs text-slate-500">
                      <p className="flex items-center gap-2"><Clock3 className="h-3.5 w-3.5" />{openingHoursText(restaurant.opening_hours, restaurant.open_time, restaurant.close_time) || 'Opening hours not set'}</p>
                      <p>{restaurant.accepts_bookings ? 'Accepting table bookings' : 'Bookings paused'} · Display order {restaurant.display_order}</p>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                      {restaurant.menu_url ? (
                        <a href={restaurant.menu_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                          <Download className="h-3.5 w-3.5" /> Menu
                        </a>
                      ) : <span className="text-xs text-slate-400">No menu uploaded</span>}
                      <button type="button" onClick={() => startEdit(restaurant)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
              <UtensilsCrossed className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-3 font-medium text-slate-800">No restaurants in this branch yet</p>
              <p className="mt-1 text-sm text-slate-500">Add a restaurant to publish its dining details to guests.</p>
            </div>
          )}
        </section>
      )}

      {activeTab === 'settings' && (
        <section className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
          <h2 className="text-lg font-semibold text-slate-900">Branch dining settings</h2>
          <p className="mt-1 text-sm text-slate-500">Set the introduction and address for new reservation notifications.</p>
          {selectedHotelId ? (
            <form onSubmit={saveBranchSettings} className="mt-6 space-y-5">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Dining introduction</span>
                <textarea value={branchIntro} onChange={(event) => setBranchIntro(event.target.value)} rows={6} maxLength={10000} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm leading-6 outline-none focus:border-amber-500" placeholder="Introduce this branch’s dining experience." />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Reservation notification email</span>
                <input type="email" value={notificationEmail} onChange={(event) => setNotificationEmail(event.target.value)} className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-amber-500" placeholder="If blank, the hotel contact email is used." />
              </label>
              <button type="submit" disabled={savingSettings} className="btn-primary inline-flex items-center gap-2 disabled:opacity-60">
                <Save className="h-4 w-4" /> {savingSettings ? 'Saving…' : 'Save branch settings'}
              </button>
            </form>
          ) : (
            <p className="mt-5 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">Select a single branch in the admin header to edit its settings.</p>
          )}
        </section>
      )}

      {selectedReservation && (
        <div className="fixed inset-0 z-[80] flex justify-end bg-slate-950/40" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedReservation(null)
        }}>
          <aside className="h-full w-full max-w-xl overflow-y-auto bg-white p-5 shadow-2xl sm:p-7" aria-label="Reservation details">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-800">Table request</p>
                <h2 className="mt-1 font-display text-2xl text-slate-900">{selectedReservation.firstName} {selectedReservation.lastName}</h2>
                <p className="mt-1 text-sm text-slate-500">{selectedReservation.id}</p>
              </div>
              <button type="button" aria-label="Close details" onClick={() => setSelectedReservation(null)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <div className="mt-6 space-y-4 rounded-xl bg-slate-50 p-4 text-sm">
              <p><strong className="text-slate-800">Restaurant:</strong> <span className="text-slate-600">{selectedReservation.restaurant} · {selectedReservation.hotelName}</span></p>
              <p><strong className="text-slate-800">When:</strong> <span className="text-slate-600">{selectedReservation.reservationDate ?? selectedReservation.date} at {selectedReservation.reservationTime ?? selectedReservation.time} ({selectedReservation.mealTime})</span></p>
              <p><strong className="text-slate-800">Party:</strong> <span className="text-slate-600">{selectedReservation.guests}</span></p>
              <p><strong className="text-slate-800">Allergies / dietary:</strong> <span className="text-slate-600">{selectedReservation.allergies || 'Not provided'}</span></p>
              <p><strong className="text-slate-800">Comments:</strong> <span className="text-slate-600">{selectedReservation.comments || 'None'}</span></p>
              <p><strong className="text-slate-800">Offers:</strong> <span className="text-slate-600">{selectedReservation.offers ? 'Opted in' : 'No'}</span></p>
              <p><strong className="text-slate-800">Submitted:</strong> <span className="text-slate-600">{new Date(selectedReservation.createdAt).toLocaleString()}</span></p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={`mailto:${selectedReservation.email}`} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"><Mail className="h-4 w-4" /> Email guest</a>
              {selectedReservation.phone && <a href={`tel:${selectedReservation.phone}`} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"><Phone className="h-4 w-4" /> Call guest</a>}
            </div>
            <div className="mt-7 border-t border-slate-200 pt-5">
              <p className="mb-3 text-sm font-semibold text-slate-800">Update status · guest will be emailed</p>
              <div className="grid grid-cols-2 gap-2">
                {(['confirmed', 'declined', 'completed', 'no_show'] as ReservationStatus[]).map((status) => (
                  <button
                    key={status}
                    type="button"
                    disabled={busyReservation === selectedReservation.id || selectedReservation.status === status}
                    onClick={() => void changeStatus(selectedReservation, status)}
                    className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${status === 'declined' || status === 'no_show' ? 'border-rose-200 text-rose-700 hover:bg-rose-50' : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'}`}
                  >
                    {status === 'confirmed' || status === 'completed' ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                    {busyReservation === selectedReservation.id ? 'Saving…' : STATUS_LABELS[status]}
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}

      {form && (
        <div className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto bg-slate-950/50 p-3 py-6 sm:p-6">
          <section className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 p-5 sm:px-7">
              <div>
                <h2 className="font-display text-2xl text-slate-900">{form.restaurantId ? 'Edit restaurant' : 'Add restaurant'}</h2>
                <p className="mt-1 text-sm text-slate-500">At least two photos are required to publish a restaurant.</p>
              </div>
              <button type="button" aria-label="Close editor" onClick={() => setForm(null)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={saveRestaurant} className="space-y-5 p-5 sm:px-7 sm:py-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">Hotel branch *</span>
                  <select value={form.hotelId ?? ''} disabled={form.restaurantId !== null} onChange={(event) => setForm({ ...form, hotelId: Number(event.target.value) || null })} required className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm disabled:bg-slate-100">
                    <option value="">Select a branch</option>
                    {hotels.map((hotel) => <option key={hotel.hotel_id} value={hotel.hotel_id}>{hotel.hotel_name} · {hotel.label}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">Restaurant name *</span>
                  <input value={form.restaurantName} onChange={(event) => setForm({ ...form, restaurantName: event.target.value })} required maxLength={120} className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm" />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">Cuisine / category</span>
                  <input value={form.cuisineType} onChange={(event) => setForm({ ...form, cuisineType: event.target.value })} maxLength={120} className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm" />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">Display order</span>
                  <input type="number" min={0} step={1} value={form.displayOrder} onChange={(event) => setForm({ ...form, displayOrder: Number(event.target.value) })} className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm" />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">Restaurant phone</span>
                  <input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} maxLength={80} className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm" />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">Restaurant email</span>
                  <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} maxLength={254} className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm" />
                </label>
              </div>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Description</span>
                <textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} rows={4} maxLength={5000} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm leading-6" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Opening hours</span>
                <textarea value={form.openingHours} onChange={(event) => setForm({ ...form, openingHours: event.target.value })} rows={2} placeholder="Daily · 7:00 AM – 11:00 PM" className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" />
              </label>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-700">Restaurant photos *</p>
                    <p className="text-xs text-slate-500">{form.images.length}/12 uploaded · JPG, PNG or WebP, max 5 MB each</p>
                  </div>
                  <button type="button" disabled={uploading || form.images.length >= 12} onClick={() => imageInput.current?.click()} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 disabled:opacity-50">
                    <ImagePlus className="h-4 w-4" /> Add photos
                  </button>
                  <input ref={imageInput} type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" multiple onChange={(event) => void uploadFiles(event.target.files, 'image')} className="sr-only" />
                </div>
                {form.images.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {form.images.map((image, index) => (
                      <div key={`${image}-${index}`} className="relative aspect-[4/3] overflow-hidden rounded-lg bg-slate-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={image} alt={`Restaurant photo ${index + 1}`} className="h-full w-full object-cover" />
                        <button type="button" aria-label={`Remove restaurant photo ${index + 1}`} onClick={() => setForm({ ...form, images: form.images.filter((_, itemIndex) => itemIndex !== index) })} className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-rose-700 shadow"><X className="h-4 w-4" /></button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-700">Menu document</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">{form.menuFileName || 'No menu uploaded · PDF or DOCX, max 10 MB'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" disabled={uploading} onClick={() => menuInput.current?.click()} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 disabled:opacity-50">
                      <FileText className="h-4 w-4" /> {form.menuUrl ? 'Replace' : 'Upload'}
                    </button>
                    {form.menuUrl && <button type="button" onClick={() => setForm({ ...form, menuUrl: '', menuFileName: '' })} className="rounded-lg px-2 py-2 text-sm text-rose-700 hover:bg-rose-50">Remove</button>}
                  </div>
                  <input ref={menuInput} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(event) => void uploadFiles(event.target.files, 'menu')} className="sr-only" />
                </div>
              </div>

              <div className="flex flex-wrap gap-5">
                <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" checked={form.acceptsBookings} onChange={(event) => setForm({ ...form, acceptsBookings: event.target.checked })} className="rounded border-slate-300 text-amber-700" />
                  Accept table bookings
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} className="rounded border-slate-300 text-amber-700" />
                  Published on guest website
                </label>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setForm(null)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700">Cancel</button>
                <button type="submit" disabled={savingRestaurant || uploading} className="btn-primary inline-flex items-center gap-2 disabled:opacity-60">
                  <Save className="h-4 w-4" /> {savingRestaurant ? 'Saving…' : 'Save restaurant'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
