'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { Building2, ChevronDown, Gift, Home, UserRound } from 'lucide-react'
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
  const mainRef = useRef<HTMLElement>(null)
  const destRef = useRef<HTMLDivElement>(null)
  const [destOpen, setDestOpen] = useState(false)
  const [mobileBranchNavOpen, setMobileBranchNavOpen] = useState(false)
  const [bookOpen, setBookOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [activeHash, setActiveHash] = useState('')
  const [menuPath, setMenuPath] = useState(pathname)
  if (pathname !== menuPath) {
    setMenuPath(pathname)
    setDestOpen(false)
    setMobileBranchNavOpen(false)
    setBookOpen(false)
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
    const main = mainRef.current
    if (
      !main ||
      !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) return

    const sections = Array.from(main.querySelectorAll<HTMLElement>('section'))
    if (!sections.length) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!(entry.target instanceof HTMLElement) || !entry.isIntersecting) return
          entry.target.classList.remove('scroll-reveal-pending')
          entry.target.classList.add('scroll-reveal-in')
          observer.unobserve(entry.target)
        })
      },
      { threshold: 0.01, rootMargin: '0px 0px -10% 0px' }
    )

    sections.forEach((section) => {
      section.classList.add('scroll-reveal')
      if (section.getBoundingClientRect().top > window.innerHeight * 0.9) {
        section.classList.add('scroll-reveal-pending')
      }
      observer.observe(section)
    })

    return () => {
      observer.disconnect()
      sections.forEach((section) => {
        section.classList.remove('scroll-reveal', 'scroll-reveal-pending', 'scroll-reveal-in')
      })
    }
  }, [pathname])

  useEffect(() => {
    const el = headerRef.current
    if (!el) return
    const apply = () =>
      document.documentElement.style.setProperty('--header-h', `${el.offsetHeight}px`)
    apply()
    const ro = new ResizeObserver(apply)
    ro.observe(el)
    return () => ro.disconnect()
  }, [scrolled, destOpen, mobileBranchNavOpen, bookOpen, branch, showBranchNav])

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
            'relative border-b border-border bg-white transition-[height] duration-[250ms] ease-out',
            scrolled ? 'h-[64px] lg:h-[80px]' : 'h-[72px] lg:h-[104px]'
          )}
        >
          <div className="relative flex h-full w-full items-stretch">
            <nav className="hidden items-stretch lg:flex">
              <Link href="/" className="nav-link flex h-full w-[186px] items-center border-r border-border pl-[44px]">
                Grand Azure Home
              </Link>
              <button
                type="button"
                id={`${destId}-btn`}
                className="nav-link inline-flex items-center gap-1 px-8"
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
            <nav aria-label="Quick links" className="flex h-full items-stretch lg:hidden">
              <Link
                href="/"
                aria-label="Home"
                className="flex w-11 items-center justify-center border-r border-border text-heading hover:bg-cream hover:text-primary"
              >
                <Home className="h-5 w-5" />
              </Link>
              <button
                type="button"
                aria-label="Choose a hotel branch"
                aria-expanded={destOpen}
                aria-controls={`${destId}-mobile-panel`}
                aria-haspopup="dialog"
                onClick={() => {
                  setDestOpen((value) => !value)
                  setBookOpen(false)
                }}
                className="flex w-11 items-center justify-center gap-0.5 border-r border-border text-heading hover:bg-cream hover:text-primary"
              >
                <Building2 className="h-5 w-5" />
                <ChevronDown className={cn('h-3 w-3 transition-transform', destOpen && 'rotate-180')} />
              </button>
            </nav>

            {/*
              Logo: the full lock-up (icon + wordmark) at the top of the page,
              shrinking to just the icon once the page is scrolled.
              The wordmark is real text, so it stays crisp and is not affected by
              empty padding inside the SVG.
            */}
            <Link
              href="/"
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
              aria-label="Grand Azure Everywhere home"
            >
              <span className="relative block h-[56px] w-[56px] lg:h-[76px] lg:w-64">
                <span
                  className={cn(
                    'absolute inset-0 hidden flex-col items-center justify-center gap-1 transition-all duration-[250ms] ease-out lg:flex',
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
                    'absolute inset-0 hidden items-center justify-center transition-all duration-[250ms] ease-out lg:flex',
                    scrolled ? 'opacity-100' : 'pointer-events-none scale-90 opacity-0'
                  )}
                >
                  <BrandMark compact className="h-11 w-11" />
                </span>
                <span className="absolute inset-0 flex items-center justify-center lg:hidden">
                  <BrandMark compact className="h-10 w-10" />
                </span>
              </span>
            </Link>

            <div className="ml-auto flex h-full items-stretch lg:hidden">
              <Link
                href={branch ? '#offers' : '/offers'}
                aria-label="Special offers"
                className="flex w-11 items-center justify-center border-l border-border text-heading hover:bg-cream hover:text-primary"
              >
                <Gift className="h-5 w-5" />
              </Link>
              <Link
                href={accountHref}
                aria-label={accountLabel}
                className="flex w-11 items-center justify-center border-l border-border text-heading hover:bg-cream hover:text-primary"
              >
                <UserRound className="h-5 w-5" />
              </Link>
            </div>

            <div className="ml-auto hidden h-full items-stretch lg:flex">
              <Link
                href={branch ? '#offers' : '/offers'}
                className={cn(
                  'nav-link inline-flex h-full items-center justify-center transition-all',
                  scrolled ? 'w-[76px]' : 'gap-1.5 px-4'
                )}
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
              <Link
                href={accountHref}
                className={cn(
                  'nav-link inline-flex h-full items-center justify-center border-l border-border transition-all',
                  scrolled ? 'w-[76px]' : 'gap-1.5 px-4'
                )}
                aria-label={accountLabel}
              >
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
          {destOpen && (
            <div
              id={`${destId}-mobile-panel`}
              role="dialog"
              aria-label="Choose a hotel branch"
              className="absolute left-0 right-0 top-full z-50 border-b border-border bg-white shadow-[0_16px_40px_rgba(90,58,46,0.08)] lg:hidden"
            >
              <nav aria-label="Hotel branches" className="mx-auto max-w-[1400px] space-y-1 px-3 py-3">
                {branches.map((item) => (
                  <Link
                    key={item.slug}
                    href={branchHref(item.slug, hotels)}
                    aria-current={branch?.slug === item.slug ? 'page' : undefined}
                    onClick={() => setDestOpen(false)}
                    className={cn(
                      'flex min-h-12 items-center justify-between px-3 text-[14px] text-heading hover:bg-cream',
                      branch?.slug === item.slug && 'font-medium text-primary'
                    )}
                  >
                    {item.name}
                  </Link>
                ))}
              </nav>
            </div>
          )}
        </div>

        {showBranchNav && branch && (
          <div className="hidden border-b border-border bg-cream lg:block">
            <div className="flex w-full items-center gap-3 px-8 py-3.5">
              <div className="min-w-[374px] leading-tight">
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
                  showNavBook ? 'w-[150px] opacity-100' : 'pointer-events-none w-0 opacity-0'
                )}
                aria-hidden={!showNavBook}
              >
                <a
                  href={`/book?destination=${branch.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  tabIndex={showNavBook ? 0 : -1}
                  className="btn-primary flex w-full items-center justify-center whitespace-nowrap"
                  onClick={() => setDestOpen(false)}
                >
                  Book Now
                </a>
              </div>
            </div>
          </div>
        )}
        {showBranchNav && branch && (
          <div className="border-b border-border bg-cream lg:hidden">
            <button
              type="button"
              className="flex min-h-11 w-full items-center justify-between gap-3 px-4 text-left"
              aria-expanded={mobileBranchNavOpen}
              aria-controls={`${destId}-branch-nav`}
              onClick={() => setMobileBranchNavOpen((value) => !value)}
            >
              <span className="min-w-0">
                <span className="block truncate font-display text-[13px] uppercase tracking-[0.12em] text-heading">
                  {branch.city}
                </span>
                <span className="block text-[9px] uppercase tracking-[0.16em] text-body">Grand Azure Hotel</span>
              </span>
              <ChevronDown
                className={cn('h-4 w-4 shrink-0 text-heading transition-transform', mobileBranchNavOpen && 'rotate-180')}
              />
            </button>
            <AnimatePresence initial={false}>
              {mobileBranchNavOpen && (
                <motion.nav
                  id={`${destId}-branch-nav`}
                  aria-label={`${branch.city} hotel sections`}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="grid grid-cols-2 gap-1 overflow-hidden px-3 pb-3"
                >
                  {BRANCH_LINKS.map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileBranchNavOpen(false)}
                      className={cn(
                        'flex min-h-10 items-center rounded-sm px-3 text-[13px] text-heading hover:bg-white',
                        activeHash === item.href && 'bg-white font-medium'
                      )}
                    >
                      {item.label}
                    </a>
                  ))}
                </motion.nav>
              )}
            </AnimatePresence>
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

      <main ref={mainRef}>{children}</main>
      <div className={showBranchNav ? 'pb-[calc(72px+env(safe-area-inset-bottom))] lg:pb-0' : undefined}>
        <PublicFooter hotels={hotels} branch={branch} />
      </div>
      {showBranchNav && branch && (
        <div className="fixed inset-x-0 bottom-0 z-[55] border-t border-border bg-white px-2 pt-2 shadow-[0_-8px_24px_rgba(90,58,46,0.12)] pb-[calc(0.5rem+env(safe-area-inset-bottom))] lg:hidden">
          <a
            href={`/book?destination=${branch.slug}`}
            target="_blank"
            rel="noreferrer"
            aria-label={`Book a stay at Grand Azure ${branch.city}`}
            className="btn-primary min-h-12 w-full text-[15px] font-semibold"
          >
            Book Now
          </a>
        </div>
      )}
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
          ? 'absolute left-0 right-0 top-full z-50 hidden border-b border-border bg-white shadow-[0_16px_40px_rgba(90,58,46,0.08)] lg:block'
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