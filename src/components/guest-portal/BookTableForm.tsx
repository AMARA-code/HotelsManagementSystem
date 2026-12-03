'use client'

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { branches } from '@/lib/constants/branches'
import { DEFAULT_BRANCH_SLUG, type BranchSlug } from '@/lib/constants/hotelBranch'
import GuestFormLayout from '@/components/guest-portal/GuestFormLayout'

export default function BookTableForm({
  defaultSlug,
  defaultVenue,
}: {
  defaultSlug?: string
  defaultVenue?: string
}) {
  const slug = (defaultSlug as BranchSlug) || DEFAULT_BRANCH_SLUG
  const branch = branches.find((b) => b.slug === slug) ?? branches[0]
  const venues = branch.dining.venues
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok'>('idle')
  const [form, setForm] = useState({
    restaurant: defaultVenue || venues[0]?.name || '',
    mealTime: '',
    guests: '',
    allergies: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    date: '',
    time: '',
    comments: '',
    offers: false,
    privacy: false,
  })

  const mealTimes = useMemo(() => ['Breakfast', 'Lunch', 'Afternoon tea', 'Dinner'], [])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.privacy) {
      toast.error('Please agree to the Privacy Policy.')
      return
    }
    setStatus('loading')
    try {
      const res = await fetch('/api/table-reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          hotelSlug: branch.slug,
          hotelName: branch.name,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Could not send request')
      setStatus('ok')
      toast.success('Table request received. A confirmation email is on its way.')
    } catch (err) {
      setStatus('idle')
      toast.error(err instanceof Error ? err.message : 'Please try again.')
    }
  }

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const value = e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value
    setForm((p) => ({ ...p, [key]: value }))
  }

  if (status === 'ok') {
    return (
      <GuestFormLayout title="Book A Table">
        <p className="mx-auto max-w-xl text-center text-[16px] leading-relaxed text-body">
          Thank you. Your table request at {branch.name} has been received. Please check your email for confirmation.
        </p>
      </GuestFormLayout>
    )
  }

  return (
    <GuestFormLayout title="Book A Table">
      <form onSubmit={submit} className="grid gap-6 md:grid-cols-3">
        <label className="block">
          <span className="guest-label">Restaurant *</span>
          <select required className="guest-input" value={form.restaurant} onChange={set('restaurant')}>
            <option value="">Select One</option>
            {venues.map((v) => (
              <option key={v.id} value={v.name}>{v.name}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="guest-label">Meal time *</span>
          <select required className="guest-input" value={form.mealTime} onChange={set('mealTime')}>
            <option value="">Select One</option>
            {mealTimes.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="guest-label">Number (adults/children) *</span>
          <input required className="guest-input" value={form.guests} onChange={set('guests')} />
        </label>
        <label className="block">
          <span className="guest-label">Allergies or dietary requirements</span>
          <input className="guest-input" value={form.allergies} onChange={set('allergies')} />
        </label>
        <label className="block">
          <span className="guest-label">First name *</span>
          <input required className="guest-input" value={form.firstName} onChange={set('firstName')} />
        </label>
        <label className="block">
          <span className="guest-label">Last name *</span>
          <input required className="guest-input" value={form.lastName} onChange={set('lastName')} />
        </label>
        <label className="block md:col-span-2">
          <span className="guest-label">Email *</span>
          <input required type="email" className="guest-input" value={form.email} onChange={set('email')} />
        </label>
        <label className="block">
          <span className="guest-label">Phone *</span>
          <input required className="guest-input" value={form.phone} onChange={set('phone')} />
        </label>
        <label className="block md:col-span-2">
          <span className="guest-label">Date *</span>
          <input required type="date" className="guest-input" value={form.date} onChange={set('date')} />
        </label>
        <label className="block">
          <span className="guest-label">Time *</span>
          <input required type="time" className="guest-input" value={form.time} onChange={set('time')} />
        </label>
        <label className="block md:col-span-3">
          <span className="guest-label">Comments</span>
          <textarea className="guest-input min-h-[120px] py-3" value={form.comments} onChange={set('comments')} />
        </label>
        <label className="flex items-center gap-3 text-[14px] text-body md:col-span-3">
          <input type="checkbox" checked={form.offers} onChange={set('offers')} />
          Notify me about special offers.
        </label>
        <label className="flex items-start gap-3 text-[14px] text-body md:col-span-3">
          <input type="checkbox" className="mt-1" checked={form.privacy} onChange={set('privacy')} />
          I consent to having this website store my submitted information so they can respond to my inquiry, and I have read and agree to the Privacy Policy.
        </label>
        <div className="md:col-span-3 flex justify-center pt-2">
          <button type="submit" disabled={status === 'loading'} className="btn-primary min-w-[160px]">
            {status === 'loading' ? 'Sending…' : 'Submit'}
          </button>
        </div>
      </form>
    </GuestFormLayout>
  )
}
