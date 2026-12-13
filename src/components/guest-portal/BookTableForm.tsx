'use client'

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { branches } from '@/lib/constants/branches'
import { DEFAULT_BRANCH_SLUG, type BranchSlug } from '@/lib/constants/hotelBranch'
import type { DiningRestaurant } from '@/types/dining'
import GuestFormLayout from '@/components/guest-portal/GuestFormLayout'

type VenueOption = {
  id: string
  name: string
  acceptsBookings: boolean
}

export default function BookTableForm({
  defaultSlug,
  defaultVenue,
  defaultRestaurantId,
  hotelId,
  restaurants = [],
}: {
  defaultSlug?: string
  defaultVenue?: string
  defaultRestaurantId?: string
  hotelId?: number
  restaurants?: DiningRestaurant[]
}) {
  const slug = (defaultSlug as BranchSlug) || DEFAULT_BRANCH_SLUG
  const branch = branches.find((item) => item.slug === slug) ?? branches[0]
  const venues = useMemo<VenueOption[]>(
    () => restaurants.length
      ? restaurants.map((restaurant) => ({
          id: String(restaurant.restaurant_id),
          name: restaurant.restaurant_name,
          acceptsBookings: restaurant.accepts_bookings,
        }))
      : branch.dining.venues.map((restaurant) => ({
          id: restaurant.id,
          name: restaurant.name,
          acceptsBookings: true,
        })),
    [branch, restaurants]
  )
  const initialVenue = venues.find((venue) => venue.id === defaultRestaurantId) ??
    venues.find((venue) => venue.id === defaultVenue || venue.name === defaultVenue) ??
    venues[0]
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok'>('idle')
  const [emailWarning, setEmailWarning] = useState('')
  const [form, setForm] = useState({
    restaurantId: initialVenue?.id ?? '',
    restaurant: initialVenue?.name ?? '',
    mealTime: '',
    adults: '2',
    children: '0',
    allergies: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    date: '',
    time: '',
    comments: '',
    offers: false,
    consent: false,
    website: '',
  })

  const mealTimes = useMemo(() => ['Breakfast', 'Lunch', 'Afternoon tea', 'Dinner'], [])

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!form.consent) {
      toast.error('Please agree to the Privacy Policy.')
      return
    }
    if (form.website) return
    const adults = Number(form.adults)
    const children = Number(form.children)
    if (!Number.isInteger(adults) || adults < 1 || !Number.isInteger(children) || children < 0 || adults + children > 20) {
      toast.error('Enter at least one adult and no more than 20 guests.')
      return
    }
    const today = new Date()
    const todayText = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
    if (!form.date || form.date < todayText) {
      toast.error('Choose today or a future reservation date.')
      return
    }
    setStatus('loading')
    setEmailWarning('')
    try {
      const response = await fetch('/api/table-reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          adults,
          children,
          consent: form.consent,
          privacy: form.consent,
          hotelId,
          hotelSlug: branch.slug,
          hotelName: branch.name,
          restaurantId: Number(form.restaurantId) || null,
        }),
      })
      const result = await response.json() as { error?: string; emailWarning?: string }
      if (!response.ok) throw new Error(result.error || 'Could not send request')
      setEmailWarning(result.emailWarning ?? '')
      setStatus('ok')
      toast.success('Table request received.')
    } catch (error) {
      setStatus('idle')
      toast.error(error instanceof Error ? error.message : 'Please try again.')
    }
  }

  const set = (key: keyof typeof form) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const value = event.target.type === 'checkbox'
      ? (event.target as HTMLInputElement).checked
      : event.target.value
    setForm((current) => ({ ...current, [key]: value }))
    if (key === 'restaurantId') {
      const selected = venues.find((venue) => venue.id === String(value))
      setForm((current) => ({
        ...current,
        restaurantId: String(value),
        restaurant: selected?.name ?? '',
      }))
    }
  }

  if (status === 'ok') {
    return (
      <GuestFormLayout title="Book A Table">
        <div className="mx-auto max-w-xl text-center">
          <p className="text-[16px] leading-relaxed text-body">
            Thank you. Your table request at {form.restaurant} in {branch.name} has been received.
            Please check your email for the request details.
          </p>
          {emailWarning && <p role="status" className="mt-4 text-sm text-amber-800">{emailWarning}</p>}
        </div>
      </GuestFormLayout>
    )
  }

  return (
    <GuestFormLayout title="Book A Table">
      <form onSubmit={submit} className="grid gap-6 md:grid-cols-3">
        <label className="block">
          <span className="guest-label">Restaurant *</span>
          <select
            required
            className="guest-input"
            value={form.restaurantId}
            onChange={set('restaurantId')}
          >
            <option value="">Select a restaurant</option>
            {venues.map((venue) => (
              <option key={venue.id} value={venue.id} disabled={!venue.acceptsBookings}>
                {venue.name}{venue.acceptsBookings ? '' : ' · Not accepting bookings'}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="guest-label">Meal time *</span>
          <select required className="guest-input" value={form.mealTime} onChange={set('mealTime')}>
            <option value="">Select one</option>
            {mealTimes.map((meal) => <option key={meal} value={meal}>{meal}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="guest-label">Adults *</span>
            <input required type="number" min="1" max="20" className="guest-input" value={form.adults} onChange={set('adults')} />
          </label>
          <label className="block">
            <span className="guest-label">Children</span>
            <input type="number" min="0" max="20" className="guest-input" value={form.children} onChange={set('children')} />
          </label>
        </div>
        <label className="block md:col-span-3">
          <span className="guest-label">Allergies or dietary requirements</span>
          <input className="guest-input" value={form.allergies} onChange={set('allergies')} maxLength={2000} />
        </label>
        <label className="block">
          <span className="guest-label">First name *</span>
          <input required autoComplete="given-name" className="guest-input" value={form.firstName} onChange={set('firstName')} maxLength={100} />
        </label>
        <label className="block">
          <span className="guest-label">Last name *</span>
          <input required autoComplete="family-name" className="guest-input" value={form.lastName} onChange={set('lastName')} maxLength={100} />
        </label>
        <label className="block">
          <span className="guest-label">Phone *</span>
          <input required type="tel" autoComplete="tel" className="guest-input" value={form.phone} onChange={set('phone')} maxLength={80} />
        </label>
        <label className="block md:col-span-2">
          <span className="guest-label">Email *</span>
          <input required type="email" autoComplete="email" className="guest-input" value={form.email} onChange={set('email')} maxLength={254} />
        </label>
        <label className="block">
          <span className="guest-label">Date *</span>
          <input required type="date" min={new Date().toISOString().slice(0, 10)} className="guest-input" value={form.date} onChange={set('date')} />
        </label>
        <label className="block">
          <span className="guest-label">Time *</span>
          <input required type="time" className="guest-input" value={form.time} onChange={set('time')} />
        </label>
        <label className="block md:col-span-3">
          <span className="guest-label">Comments</span>
          <textarea className="guest-input min-h-[120px] py-3" value={form.comments} onChange={set('comments')} maxLength={5000} />
        </label>
        <label className="flex items-center gap-3 text-[14px] text-body md:col-span-3">
          <input type="checkbox" checked={form.offers} onChange={set('offers')} />
          Notify me about special offers.
        </label>
        <label className="flex items-start gap-3 text-[14px] text-body md:col-span-3">
          <input type="checkbox" required className="mt-1" checked={form.consent} onChange={set('consent')} />
          <span>I consent to having this website store my submitted information so the hotel can respond to my inquiry, and I have read and agree to the Privacy Policy.</span>
        </label>
        <label aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
          Leave this field empty
          <input tabIndex={-1} autoComplete="off" name="website" value={form.website} onChange={set('website')} />
        </label>
        <div className="flex justify-center pt-2 md:col-span-3">
          <button type="submit" disabled={status === 'loading'} className="btn-primary min-w-[160px] disabled:cursor-not-allowed disabled:opacity-60">
            {status === 'loading' ? 'Sending…' : 'Submit'}
          </button>
        </div>
      </form>
    </GuestFormLayout>
  )
}
