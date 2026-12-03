'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { branches } from '@/lib/constants/branches'
import { DEFAULT_BRANCH_SLUG, type BranchSlug } from '@/lib/constants/hotelBranch'
import GuestFormLayout from '@/components/guest-portal/GuestFormLayout'
import ReadMore from '@/components/guest-portal/ReadMore'

const INTRO =
  'Your meeting, conference, corporate retreat, wedding or special occasion is your calling card. An opportunity to inspire your guests and set yourself apart from your competition. But it has to be perfect, not only in the little details, but in its reflection of who you are as a company.'

export default function RfpForm({ defaultSlug }: { defaultSlug?: string }) {
  const slug = (defaultSlug as BranchSlug) || DEFAULT_BRANCH_SLUG
  const branch = branches.find((b) => b.slug === slug) ?? branches[0]
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok'>('idle')
  const [form, setForm] = useState({
    title: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    country: '',
    hotel: branch.name,
    eventType: '',
    eventDate: '',
    company: '',
    participants: '',
    accommodation: '',
    contactBy: '',
    comments: '',
    offers: false,
    privacy: false,
  })

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const value = e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value
    setForm((p) => ({ ...p, [key]: value }))
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.privacy) {
      toast.error('Please agree to the Privacy Policy.')
      return
    }
    setStatus('loading')
    try {
      const res = await fetch('/api/rfp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          hotelSlug: branch.slug,
          hotelName: form.hotel,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Could not send request')
      setStatus('ok')
      toast.success('Proposal request received. Please check your email.')
    } catch (err) {
      setStatus('idle')
      toast.error(err instanceof Error ? err.message : 'Please try again.')
    }
  }

  if (status === 'ok') {
    return (
      <GuestFormLayout title="Request for proposal">
        <p className="mx-auto max-w-xl text-center text-[16px] leading-relaxed text-body">
          Thank you. Our events team will review your request and write back shortly. A confirmation has been sent to your email.
        </p>
      </GuestFormLayout>
    )
  }

  return (
    <div>
      <section className="bg-white px-4 py-12 text-center sm:px-8">
        <p className="text-[12px] uppercase tracking-[0.12em] text-body">Homepage · Meetings & Events · RFP</p>
        <h1 className="mt-4 font-display text-[40px] text-heading">Request for proposal</h1>
        <p className="mt-3 text-[13px] uppercase tracking-[0.08em] text-body">
          Meetings, conference, retreats, weddings & special occasion venues
        </p>
        <div className="mx-auto mt-6 max-w-[720px]">
          <ReadMore text={INTRO} lines={3} />
        </div>
      </section>
      <GuestFormLayout title="Events detail">
        <form onSubmit={submit} className="grid gap-6 md:grid-cols-3">
          <label>
            <span className="guest-label">Select Title*</span>
            <select required className="guest-input" value={form.title} onChange={set('title')}>
              <option value="">Select Title*</option>
              {['Mr', 'Mrs', 'Ms', 'Dr'].map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          <label>
            <span className="guest-label">First Name*</span>
            <input required className="guest-input" value={form.firstName} onChange={set('firstName')} />
          </label>
          <label>
            <span className="guest-label">Last Name*</span>
            <input required className="guest-input" value={form.lastName} onChange={set('lastName')} />
          </label>
          <label>
            <span className="guest-label">Email*</span>
            <input required type="email" className="guest-input" value={form.email} onChange={set('email')} />
          </label>
          <label>
            <span className="guest-label">Phone number</span>
            <input className="guest-input" value={form.phone} onChange={set('phone')} />
          </label>
          <label>
            <span className="guest-label">Country</span>
            <input className="guest-input" value={form.country} onChange={set('country')} />
          </label>
          <label>
            <span className="guest-label">Select Hotel*</span>
            <select required className="guest-input" value={form.hotel} onChange={set('hotel')}>
              {branches.map((b) => <option key={b.slug}>{b.name}</option>)}
            </select>
          </label>
          <label>
            <span className="guest-label">Type Of Event</span>
            <select className="guest-input" value={form.eventType} onChange={set('eventType')}>
              <option value="">Type Of Event</option>
              {['Meeting', 'Conference', 'Wedding', 'Retreat', 'Special occasion'].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            <span className="guest-label">Date of event*</span>
            <input required type="date" className="guest-input" value={form.eventDate} onChange={set('eventDate')} />
          </label>
          <label>
            <span className="guest-label">Company Name</span>
            <input className="guest-input" value={form.company} onChange={set('company')} />
          </label>
          <label>
            <span className="guest-label">No of participants*</span>
            <input required className="guest-input" value={form.participants} onChange={set('participants')} />
          </label>
          <fieldset className="flex items-center gap-6 pt-6">
            <legend className="guest-label">Do you need accommodation? *</legend>
            {['Yes', 'No'].map((v) => (
              <label key={v} className="flex items-center gap-2 text-[14px]">
                <input type="radio" name="acc" required checked={form.accommodation === v} onChange={() => setForm((p) => ({ ...p, accommodation: v }))} />
                {v}
              </label>
            ))}
          </fieldset>
          <fieldset className="flex items-center gap-6 md:col-span-3">
            <legend className="guest-label">Contact me by *</legend>
            {['Phone', 'Email'].map((v) => (
              <label key={v} className="flex items-center gap-2 text-[14px]">
                <input type="radio" name="contactBy" required checked={form.contactBy === v} onChange={() => setForm((p) => ({ ...p, contactBy: v }))} />
                {v}
              </label>
            ))}
          </fieldset>
          <label className="md:col-span-3">
            <span className="guest-label">If you have any questions, concerns, or special requests, please feel free to leave them in the comments. *</span>
            <textarea required className="guest-input min-h-[140px] py-3" value={form.comments} onChange={set('comments')} />
          </label>
          <label className="flex items-center gap-3 text-[14px] md:col-span-3">
            <input type="checkbox" checked={form.offers} onChange={set('offers')} />
            Notify me about special offers.
          </label>
          <label className="flex items-center gap-3 text-[14px] md:col-span-3">
            <input type="checkbox" checked={form.privacy} onChange={set('privacy')} />
            I have read and agree to the Privacy Policy.
          </label>
          <div className="md:col-span-3 flex justify-end">
            <button type="submit" disabled={status === 'loading'} className="btn-primary">
              {status === 'loading' ? 'Sending…' : 'Submit Request Proposal'}
            </button>
          </div>
        </form>
      </GuestFormLayout>
    </div>
  )
}
