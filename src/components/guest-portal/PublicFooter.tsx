'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Facebook, Instagram, Linkedin, Mail, Phone, Youtube, X as CloseIcon } from 'lucide-react'
import BrandMark from '@/components/guest-portal/BrandMark'
import { branches, type Branch } from '@/lib/constants/branches'
import { BRAND_NAME } from '@/lib/constants/brand'
import { branchHref, DEFAULT_BRANCH_SLUG, type HotelLike } from '@/lib/constants/hotelBranch'
import { cn } from '@/lib/utils/cn'

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M18.244 2H21.5l-7.5 8.57L22.5 22h-6.59l-5.16-6.74L5.2 22H1.94l8.03-9.17L1.5 2h6.75l4.66 6.16L18.244 2zm-1.16 18.1h1.81L7.01 3.82H5.07L17.084 20.1z" />
    </svg>
  )
}

const SOCIAL = [
  { label: 'Facebook', href: 'https://facebook.com', Icon: Facebook },
  { label: 'Instagram', href: 'https://instagram.com', Icon: Instagram },
  { label: 'X', href: 'https://x.com', Icon: XIcon },
  { label: 'YouTube', href: 'https://youtube.com', Icon: Youtube },
  { label: 'LinkedIn', href: 'https://linkedin.com', Icon: Linkedin },
]

function SocialRow({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-3 text-heading', className)}>
      {SOCIAL.map(({ label, href, Icon }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noreferrer"
          aria-label={label}
          className="transition-colors hover:text-primary"
        >
          <Icon className="h-4 w-4" />
        </a>
      ))}
    </div>
  )
}

export default function PublicFooter({
  hotels = [],
  branch,
}: {
  hotels?: HotelLike[]
  branch?: Branch
}) {
  const current = branch ?? branches.find((b) => b.slug === DEFAULT_BRANCH_SLUG) ?? branches[0]
  const [dialog, setDialog] = useState(false)
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'err'>('idle')

  async function subscribe() {
    if (!email.trim()) return
    setStatus('loading')
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      })
      setStatus(res.ok ? 'ok' : 'err')
      if (res.ok) setEmail('')
    } catch {
      setStatus('err')
    }
  }

  return (
    <footer className="mt-0 bg-white text-body">
      <div className="border-y border-border">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-3 px-6 py-5 sm:flex-row">
          <p className="font-display text-[22px] leading-tight text-heading">
            Subscribe to news, offers &amp; announcements
          </p>
          <button type="button" onClick={() => setDialog(true)} className="btn-outline shrink-0 px-4 py-2 text-[13px]">
            Newsletter Sign Up
          </button>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1200px] md:grid-cols-[1.1fr_1.6fr_0.9fr]">
        <div className="flex flex-col px-6 py-8 md:border-r md:border-border">
          <BrandMark compact className="h-12 w-12" />
          <p className="mt-3 font-display text-[13px] uppercase tracking-[0.16em] text-heading">{current.name}</p>
          <p className="text-[10px] uppercase tracking-[0.18em]">Hotel</p>
          <p className="mt-3 max-w-xs text-[13px] leading-relaxed">{current.contact.address}</p>
          <a
            href={`tel:${current.contact.phone.replace(/[^\d+]/g, '')}`}
            aria-label={`Call Grand Azure ${current.city}`}
            className="mt-2 inline-flex items-center gap-2 text-[13px] hover:text-primary"
          >
            <Phone className="h-3.5 w-3.5 shrink-0" />
            <span>T: {current.contact.phone}</span>
          </a>
          {current.contact.fax ? <p className="text-[13px]">F: {current.contact.fax}</p> : null}
          <a
            href={`mailto:${current.contact.email}`}
            aria-label={`Email Grand Azure ${current.city}`}
            className="mt-1 inline-flex items-center gap-2 text-[13px] hover:text-primary"
          >
            <Mail className="h-3.5 w-3.5 shrink-0" />
            <span className="break-all">E: {current.contact.email}</span>
          </a>
          <SocialRow className="mt-4" />
        </div>

        <div className="border-t border-border px-6 py-8 md:border-t-0 md:border-r">
          <p className="font-display text-[22px] text-heading">{BRAND_NAME}</p>
          <p className="mt-4 text-[12px] font-medium uppercase tracking-[0.12em] text-body">Explore our destinations</p>
          <nav aria-label="Hotel destinations" className="mt-2">
            <ul className="space-y-2 text-[14px]">
              {branches.map((destination) => (
                <li key={destination.slug}>
                  <Link href={branchHref(destination.slug, hotels)} className="hover:text-primary">
                    Grand Azure {destination.city}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="border-t border-border px-6 py-8 md:border-t-0">
          <ul className="space-y-2 text-[14px]">
            <li><Link href="/careers" className="hover:text-primary">Careers</Link></li>
            <li><Link href="/governance" className="hover:text-primary">Governance</Link></li>
            <li><Link href="/tour-operators" className="hover:text-primary">Tour Operators</Link></li>
            <li><Link href="/press" className="hover:text-primary">Press Centre</Link></li>
            <li><Link href="/privacy" className="hover:text-primary">FAQs</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-6 py-3 text-[13px] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-5">
            <Link href="/privacy" className="hover:text-primary">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-primary">Terms of Use</Link>
          </div>
          <p>© 2026 {BRAND_NAME}</p>
        </div>
      </div>

      {dialog && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal>
          <div className="w-full max-w-md border border-border bg-white p-6 shadow-lg">
            <div className="mb-4 flex items-start justify-between">
              <h2 className="font-display text-[22px] text-heading">Newsletter Sign Up</h2>
              <button type="button" aria-label="Close" onClick={() => setDialog(false)}>
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="guest-input"
            />
            <button type="button" onClick={subscribe} disabled={status === 'loading'} className="btn-primary mt-4 w-full">
              Subscribe
            </button>
            {status === 'ok' && <p className="mt-3 text-sm text-primary">Thank you — you are on the list.</p>}
            {status === 'err' && <p className="mt-3 text-sm text-rose-700">Could not subscribe just now.</p>}
          </div>
        </div>
      )}
    </footer>
  )
}
