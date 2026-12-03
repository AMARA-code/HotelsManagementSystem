'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, Gift, Menu, UserRound, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { cn } from '@/lib/utils/cn'
import BrandMark from '@/components/guest-portal/BrandMark'
import PublicFooter from '@/components/guest-portal/PublicFooter'
import BookingBar from '@/components/guest-portal/BookingBar'
import { branches, type Branch } from '@/lib/constants/branches'
import { getBranchImages } from '@/lib/constants/siteImages'
import {
  LAST_BRANCH_KEY,
  branchHref,
  type HotelLike,
} from '@/lib/constants/hotelBranch'
import SafeImage from '@/components/ui/SafeImage'

const BRANCH_LINKS = [
  { label: 'Accommodation', href: '#accommodation' },
  { label: 'Dining', href: '#dining' },
  { label: 'Meetings & Events', href: '#meetings' },
  { label: 'Offers', href: '#offers' },
  { label: 'Wellness', href: '#wellness' },
  { label: 'Weddings', href: '#weddings' },
  { label: 'Gallery', href: '#gallery' },
  { label: 'Sustainability', href: '#sustainability' },
  { label: 'Contact', href: '#contact' },
]

// Scroll distance (px) after which the header shrinks, the hero booking bar
// slides away and "Book Now" appears in the sub-nav. Keep in sync with
// SCROLL_THRESHOLD in BranchWebsite.tsx.
const SCROLL_THRESHOLD = 40

type PublicShellProps = {
  children: React.ReactNode
  isAuthenticated: boolean
  isStaff: boolean
  branch?: Branch
  hotels?: HotelLike[]
}

export default function PublicShell({
  children,
  isAuthenticated,
  isStaff,
  branch,
  hotels = [],
}: PublicShellProps) {
  const pathname = usePathname()
  const destId = useId()
  const headerRef = useRef<HTMLElement>(null)
  const destRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [destOpen, setDestOpen] = useState(false)
  const [bookOpen, setBookOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [activeHash, setActiveHash] = useState('')
  const [menuPath, setMenuPath] = useState(pathname)
  if (pathname !== menuPath) {
    setMenuPath(pathname)
    setDestOpen(false)
    setBookOpen(false)
    setOpen(false)
  }

  // The booking flow (/book and /book/confirmation/...) has no section links:
  // the Accommodation / Dining / Meetings... sub-nav only belongs on the hotel
  // pages themselves.
  const inBookingFlow = pathname === '/book' || pathname.startsWith('/book/')
  const showBranchNav = Boolean(branch) && !inBookingFlow

  // "Book Now" lives in the sub-nav once the visitor leaves the top of the page,
  // at the same moment the hero booking bar slides away.
  const showNavBook = showBranchNav && scrolled

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SCROLL_THRESHOLD)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const el = headerRef.current
    if (!el) return
    const apply = () =>
      document.documentElement.style.setProperty('--header-h', `${el.offsetHeight}px`)
    apply()
    const ro = new ResizeObserver(apply)
    ro.observe(el)
    return () => ro.disconnect()
  }, [scrolled, destOpen, bookOpen, branch, showBranchNav])

  useEffect(() => {
    if (!branch) return
    try {
      localStorage.setItem(LAST_BRANCH_KEY, branch.slug)
    } catch {
      /* ignore */
    }
  }, [branch])

  useEffect(() => {
    if (!showBranchNav) return
    const ids = BRANCH_LINKS.map((l) => l.href.slice(1))
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[]
    if (!els.length) return
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible?.target.id) setActiveHash(`#${visible.target.id}`)
      },
      { rootMargin: '-35% 0px -50% 0px', threshold: [0, 0.2, 0.5] }
    )
    els.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [showBranchNav, pathname])

  useEffect(() => {
    if (!destOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDestOpen(false)
    }
    const onDown = (e: MouseEvent) => {
      if (destRef.current && !destRef.current.contains(e.target as Node)) {
        setDestOpen(false)
      }
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onDown)
    }
  }, [destOpen])

  const accountHref = isAuthenticated ? (isStaff ? '/dashboard' : '/my-account') : '/login'
  const accountLabel = isAuthenticated ? (isStaff ? 'Dashboard' : 'My Account') : 'Sign In'

  return (
    <div className="min-h-screen bg-background text-body">
      <header ref={headerRef} className="sticky top-0 z-50 bg-white">
        <div
          ref={destRef}
          className={cn(
            'relative border-b border-border bg-white transition-[padding] duration-[250ms] ease-out',
            scrolled ? 'py-1.5' : 'py-2 md:py-3'
          )}
        >
          <div className="mx-auto grid max-w-[1400px] grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-6">
            <nav className="hidden items-center gap-6 md:flex">
              <Link href="/" className="nav-link">
                Grand Azure Home
              </Link>
              <button
                type="button"
                id={`${destId}-btn`}
                className="nav-link inline-flex items-center gap-1"
                onClick={() => {
                  setDestOpen((v) => !v)
                  setBookOpen(false)
                }}
                aria-expanded={destOpen}
                aria-controls={`${destId}-panel`}
                aria-haspopup="dialog"
              >
                Our Destinations
                <ChevronDown className={cn('h-3.5 w-3.5 transition-transform duration-250', destOpen && 'rotate-180')} />
              </button>
            </nav>

            {/*
              Logo: the full lock-up (icon + wordmark) at the top of the page,
              shrinking to just the icon once the page is scrolled.
              The wordmark is real text, so it stays crisp and is not affected by
              empty padding inside the SVG.
            */}
            <Link href="/" className="justify-self-center" aria-label="Grand Azure Everywhere home">
              <span className="relative block h-[76px] w-64">
                <span
                  className={cn(
                    'absolute inset-0 flex flex-col items-center justify-center gap-1 transition-all duration-[250ms] ease-out',
                    scrolled ? 'pointer-events-none scale-90 opacity-0' : 'opacity-100'
                  )}
                >
                  <BrandMark compact className="h-12 w-12" />
                  <span className="whitespace-nowrap font-display text-[17px] uppercase leading-none tracking-[0.14em] text-heading">
                    Grand Azure <span className="text-[13px] tracking-[0.2em]">Hotels</span>
                  </span>
                </span>
                <span
                  className={cn(
                    'absolute inset-0 flex items-center justify-center transition-all duration-[250ms] ease-out',
                    scrolled ? 'opacity-100' : 'pointer-events-none scale-90 opacity-0'
                  )}
                >
                  <BrandMark compact className="h-11 w-11" />
                </span>
              </span>
            </Link>

            <div className="hidden items-center justify-end gap-5 md:flex">
              <Link
                href={branch ? '#offers' : '/#offers'}
                className="nav-link inline-flex items-center gap-1.5"
                aria-label="Special Offers"
              >
                <Gift className="h-4 w-4" />
                <span
                  className={cn(
                    'overflow-hidden whitespace-nowrap transition-all duration-[250ms]',
                    scrolled ? 'max-w-0 opacity-0' : 'max-w-[140px] opacity-100'
                  )}
                >
                  Special Offers
                </span>
              </Link>
              <Link href={accountHref} className="nav-link inline-flex items-center gap-1.5" aria-label={accountLabel}>
                <UserRound className="h-4 w-4" />
                <span
                  className={cn(
                    'overflow-hidden whitespace-nowrap transition-all duration-[250ms]',
                    scrolled ? 'max-w-0 opacity-0' : 'max-w-[140px] opacity-100'
                  )}
                >
                  {accountLabel === 'Sign In' ? 'My Account' : accountLabel}
                </span>
              </Link>
            </div>

            <button
              className="justify-self-end rounded-sm border border-border p-2 md:hidden"
              onClick={() => setOpen((p) => !p)}
              aria-label="Toggle menu"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
          {destOpen && (
            <DestinationsPanel
              id={`${destId}-panel`}
              open={destOpen}
              current={branch?.slug}
              hotels={hotels}
              onClose={() => setDestOpen(false)}
              desktop
            />
          )}
        </div>

        {showBranchNav && branch && (
          <div className="hidden border-b border-border bg-cream md:block">
            <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 py-1.5 sm:px-6">
              <div className="min-w-[110px] leading-tight">
                <p className="font-display text-[12px] uppercase tracking-[0.16em] text-heading">{branch.city}</p>
                <p className="text-[9px] font-medium uppercase tracking-[0.2em] text-body">Hotel</p>
              </div>
              <nav className="flex flex-1 items-center justify-evenly text-[13px] font-medium">
                {BRANCH_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'nav-link whitespace-nowrap px-1 py-1',
                      activeHash === item.href && 'text-heading'
                    )}
                    data-active={activeHash === item.href}
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
              <div
                className={cn(
                  'overflow-hidden transition-all duration-300 ease-out',
                  showNavBook ? 'w-[110px] opacity-100' : 'pointer-events-none w-0 opacity-0'
                )}
                aria-hidden={!showNavBook}
              >
                <a
                  href={`/book?destination=${branch.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  tabIndex={showNavBook ? 0 : -1}
                  className="btn-primary whitespace-nowrap"
                  onClick={() => setDestOpen(false)}
                >
                  Book Now
                </a>
              </div>
            </div>
          </div>
        )}

        <AnimatePresence>
          {bookOpen && branch && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden border-b border-border bg-white"
            >
              <BookingBar key={branch.slug} variant="compact" hotels={hotels} defaultSlug={branch.slug} />
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] overflow-y-auto bg-white md:hidden"
          >
            <div className="flex min-h-full flex-col px-6 py-6">
              <div className="mb-8 flex items-center justify-between">
                <BrandMark stacked className="h-14 w-auto max-w-[11rem]" />
                <button type="button" onClick={() => setOpen(false)} aria-label="Close menu">
                  <X className="h-6 w-6" />
                </button>
              </div>
              <Link href="/" onClick={() => setOpen(false)} className="py-3 text-[16px] font-medium text-heading">
                Grand Azure Home
              </Link>
              <p className="mt-4 text-[12px] uppercase tracking-[0.12em] text-body">Our Destinations</p>
              {branches.map((b) => (
                <Link
                  key={b.slug}
                  href={branchHref(b.slug, hotels)}
                  onClick={() => setOpen(false)}
                  className={cn(
                    'py-2 font-display text-xl',
                    branch?.slug === b.slug ? 'text-primary' : 'text-heading'
                  )}
                >
                  {b.name}
                </Link>
              ))}
              {showBranchNav && branch && (
                <>
                  <p className="mt-6 text-[12px] uppercase tracking-[0.12em] text-body">
                    {branch.city} Hotel
                  </p>
                  {BRANCH_LINKS.map((item) => (
                    <a key={item.href} href={item.href} onClick={() => setOpen(false)} className="py-2 text-heading">
                      {item.label}
                    </a>
                  ))}
                </>
              )}
              <Link href="/#offers" onClick={() => setOpen(false)} className="mt-4 py-3 text-heading">
                Special Offers
              </Link>
              <Link href={accountHref} onClick={() => setOpen(false)} className="py-3 text-heading">
                {accountLabel}
              </Link>
              {isStaff && isAuthenticated && (
                <Link href="/dashboard" onClick={() => setOpen(false)} className="py-3 text-heading">
                  Dashboard
                </Link>
              )}
              {!inBookingFlow && (
                <a
                  href={branch ? `/book?destination=${branch.slug}` : '/book'}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary mt-6"
                  onClick={() => setOpen(false)}
                >
                  Book Now
                </a>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main>{children}</main>
      <PublicFooter hotels={hotels} branch={branch} />
    </div>
  )
}

function DestinationsPanel({
  id,
  open,
  current,
  hotels,
  onClose,
  desktop,
}: {
  id: string
  open: boolean
  current?: string
  hotels: HotelLike[]
  onClose: () => void
  desktop?: boolean
}) {
  if (!open) return null
  return (
    <div
      id={id}
      role="dialog"
      aria-label="Our Destinations"
      className={cn(
        desktop
          ? 'absolute left-0 right-0 top-full z-50 border-b border-border bg-white shadow-[0_16px_40px_rgba(90,58,46,0.08)]'
          : 'mt-4'
      )}
    >
      <div className="mx-auto max-w-[1400px] px-6 py-10 sm:px-10">
      <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-body">Pakistan</p>
      <div className="mt-5 grid gap-6 sm:grid-cols-3">
        {branches.map((b) => {
          const img = getBranchImages(b.slug)
          const active = current === b.slug
          return (
            <Link
              key={b.slug}
              href={branchHref(b.slug, hotels)}
              onClick={onClose}
              className="hover-lift group block"
            >
              <div className="img-zoom relative aspect-[4/3] overflow-hidden">
                <SafeImage
                  src={img.card}
                  alt=""
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  sizes="280px"
                />
              </div>
              <p
                className={cn(
                  'mt-3 font-display text-[18px]',
                  active ? 'text-primary' : 'text-heading'
                )}
              >
                {b.name}
              </p>
            </Link>
          )
        })}
      </div>
      </div>
    </div>
  )
}