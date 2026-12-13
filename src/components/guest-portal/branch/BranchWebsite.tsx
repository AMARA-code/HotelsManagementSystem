'use client'

import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import {
  AirVent,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Download,
  Droplets,
  Lock,
  Mail,
  Pause,
  Phone,
  Play,
  Shirt,
  Tv,
  Wifi,
  Wine,
  X,
} from 'lucide-react'
import type { Branch, Room } from '@/lib/constants/branches'
import { branches } from '@/lib/constants/branches'
import { getBranchImages, type GalleryCategory } from '@/lib/constants/siteImages'
import { branchHref, type HotelLike } from '@/lib/constants/hotelBranch'
import type { VenueMenu } from '@/lib/guest-forms/store'
import type { DiningRestaurant } from '@/types/dining'
import BookingBar from '@/components/guest-portal/BookingBar'
import ScrollToTop from '@/components/guest-portal/ScrollToTop'
import Reveal from '@/components/guest-portal/Reveal'
import ReadMore from '@/components/guest-portal/ReadMore'
import SafeImage from '@/components/ui/SafeImage'
import { cn } from '@/lib/utils/cn'

// Keep in sync with SCROLL_THRESHOLD in PublicShell.tsx.
const SCROLL_THRESHOLD = 40
const GALLERY_PAGE_SIZE = 5

type RoomType = {
  room_type_id: number
  hotel_id: number
  type_name: string
  type_category: string
  description: string
  max_occupancy: number
  base_price: number | string
}

function matchSupabaseRoom(room: Room, supabaseRooms: RoomType[]): RoomType | undefined {
  const n = room.name.toLowerCase()
  const scored = supabaseRooms.map((r) => {
    const t = r.type_name.toLowerCase()
    let score = 0
    if (n.includes('presidential') && t.includes('presidential')) score += 8
    if (n.includes('royal') && (t.includes('presidential') || t.includes('royal'))) score += 7
    if (n.includes('sea') && t.includes('sea')) score += 6
    if (n.includes('margalla') && t.includes('margalla')) score += 6
    if (n.includes('executive') && t.includes('executive')) score += 5
    if (n.includes('family') && t.includes('family')) score += 5
    if (n.includes('heritage') && t.includes('heritage')) score += 5
    if (n.includes('courtyard') && t.includes('courtyard')) score += 5
    if (n.includes('club') && t.includes('club')) score += 4
    if (n.includes('diplomat') && t.includes('diplomat')) score += 4
    if (n.includes('deluxe') && t.includes('deluxe')) score += 2
    if (n.includes('standard') && t.includes('standard')) score += 3
    return { r, score }
  })
  return scored.sort((a, b) => b.score - a.score)[0]?.score ? scored[0].r : undefined
}

const AMENITY_ICONS = [
  { label: 'Wi-Fi', Icon: Wifi },
  { label: '24h service', Icon: Clock },
  { label: 'Air conditioning', Icon: AirVent },
  { label: 'Hair dryer', Icon: Droplets },
  { label: 'Safe', Icon: Lock },
  { label: 'Minibar', Icon: Wine },
  { label: 'Kettle', Icon: Coffee },
  { label: 'TV', Icon: Tv },
  { label: 'Iron', Icon: Shirt },
  { label: 'Phone', Icon: Phone },
]

export default function BranchWebsite({
  branch,
  hotelId,
  hotels,
  roomTypes,
  menus,
  diningRestaurants,
  diningIntro,
  onBookRoom,
}: {
  branch: Branch
  hotelId?: number
  hotels: HotelLike[]
  roomTypes: RoomType[]
  menus: VenueMenu[]
  diningRestaurants: DiningRestaurant[]
  diningIntro?: string | null
  onBookRoom: (roomTypeId: number) => void
}) {
  const images = getBranchImages(branch.slug)
  // Keyless embed: works without enabling any Google Cloud API.
  const mapSrc = `https://maps.google.com/maps?q=${branch.contact.lat},${branch.contact.lng}&z=15&output=embed`

  return (
    <div className="bg-white">
      {/* Hero and booking bar sit OUTSIDE .page-frame, so no vertical lines run through them */}
      <HeroSlider branch={branch} slides={images.heroSlides} />
      <HeroBookingDock hotels={hotels} slug={branch.slug} />
      <div className="page-frame">
        <Intro branch={branch} />
        <Accommodation
          branch={branch}
          images={images.rooms}
          roomTypes={roomTypes}
          hotelId={hotelId}
          onBookRoom={onBookRoom}
        />
        <Dining
          branch={branch}
          diningImages={images.dining}
          menus={menus}
          hotelId={hotelId}
          restaurants={diningRestaurants}
          diningIntro={diningIntro}
        />
        <Meetings branch={branch} image={images.meetings} />
        <Offers branch={branch} images={images.offers} />
        <Wellness
          branch={branch}
          image={images.wellness}
          slides={images.gallery.filter((item) => item.category === 'Facilities')}
          menus={menus}
        />
        <Weddings
          branch={branch}
          image={images.weddings}
          slides={images.gallery.filter((item) => item.category === 'Meetings')}
        />
        <Experiences branch={branch} items={images.experienceItems} />
        <Gallery key={branch.slug} branch={branch} items={images.gallery} />
        <Sustainability branch={branch} image={images.sustainability} />
        <Contact branch={branch} mapSrc={mapSrc} hotels={hotels} />
      </div>
      <ScrollToTop />
    </div>
  )
}

/**
 * Full booking controls stay in the desktop hero. Smaller screens use the
 * fixed Book Now link in PublicShell and complete date selection on /book.
 */
function HeroBookingDock({ hotels, slug }: { hotels: HotelLike[]; slug: Branch['slug'] }) {
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    const onScroll = () => setHidden(window.scrollY > SCROLL_THRESHOLD)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div
      id="hero-booking-bar"
      aria-hidden={hidden}
      className={cn(
        'hidden z-40 w-full bg-white transition-[transform,opacity,visibility] duration-300 ease-out lg:block',
        'lg:fixed lg:inset-x-0 lg:bottom-0 lg:shadow-[0_-8px_24px_rgba(90,58,46,0.08)]',
        hidden && 'lg:invisible lg:translate-y-full lg:opacity-0'
      )}
    >
      <BookingBar key={slug} hotels={hotels} defaultSlug={slug} />
    </div>
  )
}

function HeroSlider({ branch, slides }: { branch: Branch; slides: string[] }) {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [progress, setProgress] = useState(0)
  const total = Math.max(1, Math.min(slides.length, Math.max(branch.heroSlides.length, slides.length)))

  useEffect(() => {
    if (!playing) return
    const started = Date.now()
    const duration = 6000
    const tick = window.setInterval(() => {
      const p = Math.min(1, (Date.now() - started) / duration)
      setProgress(p)
      if (p >= 1) setIndex((i) => (i + 1) % total)
    }, 80)
    return () => window.clearInterval(tick)
  }, [playing, index, total])

  const heading = branch.heroSlides[index % branch.heroSlides.length]?.heading ?? branch.tagline

  return (
    <section className="bg-white px-3 pb-0 pt-3 md:px-4 md:pt-4">
      <div className="relative h-[calc(100svh/var(--page-scale)-var(--header-h,9rem)-5rem)] min-h-[220px] w-full overflow-hidden lg:h-[calc(100svh/var(--page-scale)-16rem)] lg:min-h-[300px]">
        {slides.slice(0, total).map((src, i) => (
          <div
            key={src + i}
            className={cn(
              'absolute inset-0 transition-opacity duration-700',
              i === index ? 'opacity-100' : 'opacity-0'
            )}
          >
            <SafeImage src={src} alt="" fill priority={i === 0} className="object-cover" sizes="100vw" />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />

        <div className="absolute bottom-12 left-6 right-6 md:bottom-16 md:left-10 md:right-[20rem]">
          <p className="eyebrow text-[11px] text-white/80">{branch.name}</p>
          <h1 className="mt-2 max-w-2xl font-display text-[clamp(1.5rem,0.9rem+1.6vw,2.25rem)] leading-tight text-white">
            {heading}
          </h1>
        </div>

        <div className="absolute bottom-10 right-4 flex flex-col items-end gap-3 text-white md:bottom-14 md:right-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
              onClick={() => setPlaying((p) => !p)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/70 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              aria-label="Previous slide"
              onClick={() => setIndex((i) => (i - 1 + total) % total)}
              className="p-1 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Next slide"
              onClick={() => setIndex((i) => (i + 1) % total)}
              className="p-1 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
          <div className="flex items-end gap-3">
            {Array.from({ length: total }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIndex(i)}
                className="flex min-w-[28px] flex-col items-center gap-1"
                aria-label={`Go to slide ${i + 1}`}
              >
                <span className={cn('text-[11px] tracking-wide', i === index ? 'text-white' : 'text-white/60')}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="h-px w-8 overflow-hidden bg-white/35">
                  <span
                    className="block h-full bg-white"
                    style={{ width: i === index ? `${progress * 100}%` : i < index ? '100%' : '0%' }}
                  />
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}


const WELCOME_COPY: Record<Branch['slug'], string> = {
  karachi:
    "On Karachi's Clifton seafront, Grand Azure pairs contemporary comfort with the warmth and energy of the coast. Discover thoughtfully appointed rooms and suites, distinctive dining, and welcoming spaces for business and celebrations. With the Arabian Sea and the city's best-loved destinations close at hand, every stay offers a relaxed base from which to experience Karachi.",
  islamabad:
    "Set among landscaped gardens beneath the Margalla Hills, Grand Azure Islamabad offers a calm retreat in Pakistan's capital. Light-filled rooms, inviting dining and refined spaces for business, family and leisure make each stay feel effortless. Explore the city's landmarks or unwind in the quiet of the gardens.",
  lahore:
    "In the cultural heart of Lahore, Grand Azure brings together heritage-inspired architecture, contemporary comfort and the warmth of Punjabi hospitality. Hand-crafted woodwork and carved details echo the city's history, while thoughtfully appointed rooms, destination dining and welcoming spaces for business, celebrations and leisure make every stay distinctly local.",
}

function Intro({ branch }: { branch: Branch }) {
  return (
    <section className="welcome-section py-16 md:py-24">
      <div className="page-inner text-center">
        <Reveal>
          <h2 className="mx-auto max-w-[1200px] font-display text-[clamp(2.4rem,5vw,5rem)] leading-[1.04] text-heading">
            <span className="block">Welcome to</span>
            <span className="block">{branch.name}</span>
          </h2>
        </Reveal>
        <Reveal delay={100}>
          <p className="section-kicker mt-5 leading-snug">
            {branch.tagline}
          </p>
        </Reveal>
        <Reveal delay={200}>
          <div className="mx-auto mt-7 max-w-[1200px]">
            <ReadMore text={WELCOME_COPY[branch.slug]} lines={3} chevron />
          </div>
        </Reveal>
      </div>
    </section>
  )
}
// ─────────────────────────────────────────────────────────────────────────────
// In BranchWebsite.tsx, REPLACE everything from the old ACCOMMODATION_COPY
// constant down to the end of `function Accommodation(...) { ... }` (the line
// before "function Dining") with everything in this file.
// (This replaces the previous Accommodation.replacement.tsx.)
// No new imports needed. You can delete the old AMENITY_ICONS constant.
// ─────────────────────────────────────────────────────────────────────────────

// ── Hotel intro (first paragraph shows 3 lines until "Read More") ───────────
const ACCOMMODATION_COPY: Record<Branch['slug'], string[]> = {
  karachi: [
    'Grand Azure Karachi offers five distinctive room types, from calm Deluxe Rooms to the signature Presidential Suite, each designed for restful nights and easy days by the sea. Warm wood finishes, soft linens and floor-to-ceiling windows bring light and the sea breeze into every space.',
    'Every room is equipped with premium amenities including rain showers, a Nespresso machine and a fully stocked minibar, with butler service available in our suites.',
    'Set on the Clifton seafront, the hotel offers sweeping views of the Arabian Sea and the city skyline. Whether you are travelling for business or leisure, every stay is elevated by attentive, personalised service and a genuine Karachi welcome.',
  ],
  islamabad: [
    'Grand Azure Islamabad offers five distinctive room types, from quiet garden-view Deluxe Rooms to the signature Presidential Suite, each designed for restful nights and easy days beneath the Margalla Hills. Natural light, warm timber and soft furnishings create a calm sense of place.',
    'Every room is equipped with premium amenities including rain showers, a tea and coffee station and high-speed Wi-Fi, with Club Room guests enjoying access to our private lounge.',
    'Nestled within landscaped gardens, the hotel offers tranquil views of the Margalla Hills. Whether you are visiting for business or leisure, every stay is elevated by attentive, personalised service designed to exceed expectations in the heart of the capital.',
  ],
  lahore: [
    'Grand Azure Lahore offers five distinctive room types, from heritage-inspired Deluxe Rooms to the grand Royal Suite, each designed for restful nights and easy days in the cultural heart of Pakistan. Hand-crafted woodwork, carved details and warm tones echo the havelis of the Walled City.',
    'Every room is equipped with premium amenities including rain showers, a tea and coffee station and a comfortable work area, with butler service available in our suites.',
    'Arranged around a central courtyard garden and fountain, the hotel offers quiet views and a true sense of retreat. Whether you are here for business, a wedding or leisure, every stay is elevated by attentive, personalised service and rich Punjabi hospitality.',
  ],
}

// ── Room "Read More" content (edit freely to match your real offering) ─────
// `lead` is appended to the room's own description (first, clamped paragraph).
// `more` paragraphs and `inclusions` bullets show after clicking "Read More".
const ROOM_MORE: Record<Branch['slug'], { lead: string; more: string[]; inclusions: string[] }> = {
  karachi: {
    lead: 'Thoughtfully designed with warm finishes and modern comforts, the room is a restful retreat that reflects the character of the Clifton seafront. A dedicated dressing area, a stocked minibar and in-room coffee and tea facilities are all close at hand.',
    more: [
      '24-hour room service adds to your convenience, and a well-appointed bathroom with a rain shower completes the experience. Interconnecting rooms are also available for families and groups.',
      'Smoking rooms are available upon request, subject to availability.',
    ],
    inclusions: [
      'Complimentary daily buffet breakfast',
      'Free high-speed Wi-Fi and a daily newspaper',
      'Access to the fitness centre and swimming pool',
      'Choice of king-size or twin beds',
      'In-room safe and a modern en-suite bathroom',
      'Welcome amenities: fruit platter, dry nuts, mineral water, tea and coffee',
    ],
  },
  islamabad: {
    lead: 'Thoughtfully designed with natural light and warm timber, the room is a tranquil escape with calm views of the landscaped gardens and the city beyond. A dedicated dressing area, a stocked minibar and in-room coffee and tea facilities are all close at hand.',
    more: [
      '24-hour room service adds to your convenience, and a well-appointed bathroom completes the experience with thoughtful touches. Interconnecting rooms are also available for families and groups.',
      'Smoking rooms are available upon request, subject to availability.',
    ],
    inclusions: [
      'Complimentary daily buffet breakfast',
      'Free calls and a daily local newspaper',
      'Full access to the health club, including gym and swimming pool',
      'Choice of king-size or twin beds',
      'In-room safe and a modern en-suite bathroom',
      'Welcome amenities: fruit platter, dry nuts, mineral water, tea and coffee',
    ],
  },
  lahore: {
    lead: 'Thoughtfully designed with hand-crafted woodwork and warm tones, the room is a restful retreat inspired by the havelis of the Walled City. A dedicated dressing area, a stocked minibar and in-room coffee and tea facilities are all close at hand.',
    more: [
      '24-hour room service adds to your convenience, and a well-appointed bathroom with a rain shower completes the experience. Interconnecting rooms are also available for families and groups.',
      'Smoking rooms are available upon request, subject to availability.',
    ],
    inclusions: [
      'Complimentary daily buffet breakfast',
      'Free high-speed Wi-Fi and a daily newspaper',
      'Access to the wellness centre and swimming pool',
      'Choice of king-size or twin beds',
      'In-room safe and a modern en-suite bathroom',
      'Welcome amenities: fruit platter, dry nuts, mineral water, tea and coffee',
    ],
  },
}

// ── Thin-line amenity icons (48x48 grid, drawn with currentColor) ───────────
const ICON_PROPS = {
  viewBox: '0 0 48 48',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

const AMENITY_LIST: { label: string; tooltip: string; icon: (c: string) => React.ReactNode }[] = [
  {
    label: 'Wi-Fi',
    tooltip: 'Complimentary high-speed Wi-Fi',
    icon: (c) => (
      <svg {...ICON_PROPS} className={c}>
        <path d="M5 18c10-9 28-9 38 0" />
        <path d="M11 25c7-6 19-6 26 0" />
        <path d="M17 31c4-3 10-3 14 0" />
        <circle cx="24" cy="38" r="2" />
      </svg>
    ),
  },
  {
    label: '24h service',
    tooltip: '24-hour room service',
    icon: (c) => (
      <svg {...ICON_PROPS} className={c}>
        <circle cx="19" cy="15" r="10" />
        <text x="19" y="19" textAnchor="middle" fontSize="11" fill="currentColor" stroke="none">
          24
        </text>
        <path d="M8 41h32" />
        <path d="M12 41a12 12 0 0 1 24 0" />
        <path d="M24 29v-2M21 27h6" />
        <path d="M34 20l3-2M36 26l3 0M33 13l2-3" />
      </svg>
    ),
  },
  {
    label: 'Air conditioning',
    tooltip: 'Individually controlled air conditioning',
    icon: (c) => (
      <svg {...ICON_PROPS} className={c}>
        <rect x="4" y="10" width="40" height="16" rx="2" />
        <path d="M9 18h18M32 15h8" />
        <path d="M13 31c-1.5 2 1.5 3 0 5M21 31c-1.5 2 1.5 3 0 5M29 31c-1.5 2 1.5 3 0 5M37 31c-1.5 2 1.5 3 0 5" />
      </svg>
    ),
  },
  {
    label: 'Hair dryer',
    tooltip: 'Hair dryer',
    icon: (c) => (
      <svg {...ICON_PROPS} className={c}>
        <path d="M6 12h22c6 0 11 4 11 9s-5 9-11 9H6z" />
        <path d="M14 30l-2 14h7l3-14" />
        <path d="M42 15h3M43 21h3M42 27h3" />
      </svg>
    ),
  },
  {
    label: 'Safe',
    tooltip: 'In-room safe',
    icon: (c) => (
      <svg {...ICON_PROPS} className={c}>
        <rect x="6" y="6" width="36" height="36" rx="3" />
        <circle cx="21" cy="24" r="10" />
        <circle cx="21" cy="24" r="3" />
        <path d="M21 14v7M21 27v7M11 24h7M24 24h7" />
        <path d="M37 17v14" />
      </svg>
    ),
  },
  {
    label: 'Minibar',
    tooltip: 'Fully stocked minibar',
    icon: (c) => (
      <svg {...ICON_PROPS} className={c}>
        <rect x="8" y="5" width="32" height="38" rx="2" />
        <path d="M8 22h32M8 36h32" />
        <path d="M14 10h4v8h-4zM21 10h4v8h-4zM28 10h4v8h-4z" />
        <path d="M14 27h4v7h-4zM28 27h4v7h-4z" />
        <path d="M12 43v2M36 43v2" />
      </svg>
    ),
  },
  {
    label: 'Kettle',
    tooltip: 'Kettle with tea and coffee',
    icon: (c) => (
      <svg {...ICON_PROPS} className={c}>
        <path d="M12 17h20l3 24H9z" />
        <path d="M14 17c0-5 4-9 8-9s8 4 8 9" />
        <path d="M22 8V5" />
        <path d="M34 22c7 0 7 13 0 13" />
        <path d="M7 44h30" />
      </svg>
    ),
  },
  {
    label: 'TV',
    tooltip: 'Smart TV',
    icon: (c) => (
      <svg {...ICON_PROPS} className={c}>
        <rect x="4" y="9" width="40" height="26" rx="2" />
        <path d="M24 35v7M15 42h18" />
        <path d="M9 14l6-3" />
      </svg>
    ),
  },
  {
    label: 'Iron',
    tooltip: 'Iron and ironing board',
    icon: (c) => (
      <svg {...ICON_PROPS} className={c}>
        <path d="M24 5v4" />
        <path d="M24 9a3.5 3.5 0 1 0-3.5-3.5" />
        <path d="M24 12L5 25l5 6 5-3v16h18V28l5 3 5-6z" transform="scale(.86) translate(4 3)" />
      </svg>
    ),
  },
  {
    label: 'Phone',
    tooltip: 'Direct-dial telephone',
    icon: (c) => (
      <svg {...ICON_PROPS} className={c}>
        <rect x="8" y="17" width="34" height="26" rx="2" />
        <path d="M8 6h13v11H8z" />
        <path d="M13 6V4" />
        <circle cx="26" cy="23" r=".8" />
        <circle cx="31" cy="23" r=".8" />
        <circle cx="36" cy="23" r=".8" />
        <circle cx="26" cy="29" r=".8" />
        <circle cx="31" cy="29" r=".8" />
        <circle cx="36" cy="29" r=".8" />
        <circle cx="26" cy="35" r=".8" />
        <circle cx="31" cy="35" r=".8" />
        <circle cx="36" cy="35" r=".8" />
      </svg>
    ),
  },
]

function Accommodation({
  branch,
  images,
  roomTypes,
  hotelId,
  onBookRoom,
}: {
  branch: Branch
  images: Record<string, string>
  roomTypes: RoomType[]
  hotelId?: number
  onBookRoom: (id: number) => void
}) {
  const [selectedId, setSelectedId] = useState(branch.rooms[0]?.id ?? '')
  const [perks, setPerks] = useState(false)
  const [expanded, setExpanded] = useState(false) // hotel intro
  const [roomExpanded, setRoomExpanded] = useState(false) // room description
  const room = branch.rooms.find((r) => r.id === selectedId) ?? branch.rooms[0]
  const matched = room ? matchSupabaseRoom(room, roomTypes) : undefined
  const image = room ? images[room.id] ?? '/images/rooms/standard-room.jpg' : '/images/rooms/standard-room.jpg'
  const copy = ACCOMMODATION_COPY[branch.slug]
  const roomMore = ROOM_MORE[branch.slug]

  return (
    <section id="accommodation" className="scroll-mt-[var(--header-h,8.5rem)] bg-white py-10 md:py-14">
      <div className="page-inner">
        {/* ── Heading + intro ───────────────────────────────────────────── */}
        <div className="text-center">
          <Reveal>
            <h2 className="section-title">Accommodation</h2>
          </Reveal>
          <Reveal delay={80}>
            <p className="section-kicker mt-2">Timeless comfort in {branch.city}</p>
          </Reveal>
          <Reveal delay={160}>
            <div className="mx-auto mt-4 max-w-[720px] text-[15px] leading-[1.8] text-body">
              {expanded ? (
                <div className="space-y-3">
                  {copy.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
              ) : (
                <p className="line-clamp-3">{copy[0]}</p>
              )}
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                aria-expanded={expanded}
                className="mt-2 inline-flex items-center gap-1 text-[14px] font-medium text-primary hover:text-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                {expanded ? 'Read Less' : 'Read More'}
                <ChevronDown className={cn('h-4 w-4 transition-transform duration-300', expanded && 'rotate-180')} />
              </button>
            </div>
          </Reveal>
        </div>

        {/* ── General amenities (compact, centred) ──────────────────────── */}
        <Reveal delay={220}>
          <div className="mt-7 flex flex-col items-center gap-6">
            <span className="rounded-sm bg-[#F1EBE2] px-4 py-2.5 text-[14px] font-medium text-heading">
              General Amenities
            </span>
            <ul className="mx-auto grid w-full max-w-[520px] grid-cols-5 gap-x-1 gap-y-4 text-[#5B3A2E] lg:flex lg:max-w-none lg:flex-wrap lg:items-center lg:justify-center lg:gap-x-10 xl:gap-x-14 2xl:gap-x-[72px]">
              {AMENITY_LIST.map(({ label, tooltip, icon }) => (
                <li key={label} className="group relative flex justify-center">
                  <button
                    type="button"
                    aria-label={tooltip}
                    className="flex h-12 w-12 items-center justify-center transition-colors duration-200 hover:text-primary focus-visible:text-primary focus-visible:outline-none lg:h-[56px] lg:w-[56px]"
                  >
                    {icon('h-9 w-9 lg:h-[46px] lg:w-[46px]')}
                  </button>
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 w-max max-w-[9rem] -translate-x-1/2 rounded-sm bg-heading px-3 py-1.5 text-center text-[12px] font-medium leading-snug text-white opacity-0 transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100 lg:max-w-none lg:whitespace-nowrap"
                  >
                    {tooltip}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>

        {/* ── Room selector + image ─────────────────────────────────────── */}
        {room && (
          <div className="mt-10 grid items-stretch gap-0 md:mt-14 lg:grid-cols-2">
            <Reveal className="bg-cream px-5 py-8 sm:px-8 lg:px-12 lg:py-12">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
                <div className="relative w-full sm:max-w-[300px]">
                  <label htmlFor="room-type-select" className="sr-only">
                    Room type
                  </label>
                  <select
                    id="room-type-select"
                    value={selectedId}
                    onChange={(e) => {
                      setSelectedId(e.target.value)
                      setPerks(false)
                      setRoomExpanded(false)
                    }}
                    className="h-12 w-full cursor-pointer appearance-none rounded-sm border-0 bg-[#F1EBE2] px-4 pr-10 text-[15px] text-heading focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    {branch.rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-heading" />
                </div>
                <button
                  type="button"
                  onClick={() => setPerks((v) => !v)}
                  aria-expanded={perks}
                  className={cn(
                    'self-start text-[15px] font-medium underline-offset-4 transition-colors sm:self-auto sm:whitespace-nowrap',
                    perks ? 'text-body/60 no-underline' : 'text-heading underline hover:text-primary',
                  )}
                >
                  Exclusive Perks Include
                </button>
              </div>

              <div key={room.id} className="animate-[fadeInUp_0.45s_ease]">
                <h3 className="mt-7 font-display text-[clamp(1.6rem,1.3rem+0.8vw,2rem)] text-heading">{room.name}</h3>

                <div className="mt-3 text-[15px] leading-[1.8] text-body">
                  {roomExpanded ? (
                    <div className="space-y-3">
                      <p>
                        {room.description} {roomMore.lead}
                      </p>
                      {roomMore.more.map((p) => (
                        <p key={p}>{p}</p>
                      ))}
                      <ul className="list-disc space-y-1 pl-5 pt-1">
                        {roomMore.inclusions.map((i) => (
                          <li key={i}>{i}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p className="line-clamp-4">
                      {room.description} {roomMore.lead}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => setRoomExpanded((v) => !v)}
                    aria-expanded={roomExpanded}
                    className="mt-2 inline-flex items-center gap-1 text-[14px] font-medium text-primary hover:text-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    {roomExpanded ? 'Read Less' : 'Read More'}
                    <ChevronDown className={cn('h-4 w-4 transition-transform duration-300', roomExpanded && 'rotate-180')} />
                  </button>
                </div>

                <ul className="mt-5 space-y-3 text-[15px] text-body">
                  <li className="flex items-center gap-3">
                    <svg viewBox="0 0 32 24" className="h-6 w-8 shrink-0 text-[#5B3A2E]" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M3 20V9a2 2 0 0 1 2-2h22a2 2 0 0 1 2 2v11" />
                      <path d="M3 15h26" />
                      <rect x="7" y="9" width="7" height="4" />
                      <rect x="18" y="9" width="7" height="4" />
                      <path d="M3 20v2M29 20v2" />
                    </svg>
                    {room.beds}
                  </li>
                  <li className="flex items-center gap-3">
                    <svg viewBox="0 0 24 24" className="h-6 w-8 shrink-0 text-[#5B3A2E]" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6" />
                    </svg>
                    {room.size}
                  </li>
                </ul>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
                  <p className="font-display text-[22px] text-heading">
                    PKR {room.pricePerNight.toLocaleString('en-PK')}
                    <span className="ml-1 font-sans text-[13px] text-body">per night</span>
                  </p>
                  <a
                    className="btn-primary"
                    target="_blank"
                    rel="noreferrer"
                    href={
                      matched
                        ? `/book?destination=${branch.slug}&roomTypeId=${matched.room_type_id}${hotelId ? `&hotelId=${hotelId}` : ''}`
                        : hotelId
                          ? `/book?hotelId=${hotelId}&destination=${branch.slug}`
                          : `/book?destination=${branch.slug}`
                    }
                  >
                    Book This Room
                  </a>
                </div>
              </div>
            </Reveal>

            {/* Image + perks overlay (opens ON the picture, like the reference) */}
            <Reveal delay={100} className="relative min-h-[340px] overflow-hidden sm:min-h-[420px] lg:min-h-[670px]">
              <div key={image} className="absolute inset-0 animate-[fadeInUp_0.5s_ease]">
                <SafeImage src={image} alt={room.name} fill className="object-cover" sizes="(min-width: 1024px) 50vw, 100vw" />
              </div>
              {perks && (
                <div
                  role="dialog"
                  aria-label="Exclusive perks"
                  className="absolute inset-x-4 top-4 z-10 max-h-[calc(100%-2rem)] overflow-y-auto bg-white px-6 pb-6 pt-12 shadow-lg animate-[fadeInUp_0.3s_ease] sm:inset-x-auto sm:left-[6%] sm:top-[8%] sm:w-[72%] sm:px-8 sm:pb-8 sm:pt-14"
                >
                  <button
                    type="button"
                    onClick={() => setPerks(false)}
                    aria-label="Close perks"
                    className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center text-heading hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
                      <path d="M5 5l14 14M19 5L5 19" />
                    </svg>
                  </button>
                  <ul className="list-disc space-y-1 pl-5 text-[16px] leading-[1.9] text-body">
                    {room.amenities.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </div>
              )}
            </Reveal>
          </div>
        )}
      </div>
    </section>
  )
}
function Dining({
  branch,
  diningImages,
  menus,
  hotelId,
  restaurants,
  diningIntro,
}: {
  branch: Branch
  diningImages: Record<string, [string, string]>
  menus: VenueMenu[]
  hotelId?: number
  restaurants: DiningRestaurant[]
  diningIntro?: string | null
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const venues = useMemo(() => {
    if (!restaurants.length) {
      return branch.dining.venues.map((item) => ({
        id: item.id,
        name: item.name,
        cuisine: item.cuisine,
        description: item.description,
        hours: item.hours,
        images: diningImages[item.id] ?? ['/images/amenities/restaurant.jpg', '/images/hero-room.jpg'],
        phone: branch.contact.phone,
        email: branch.contact.email,
        menuUrl: null as string | null,
        menuFileName: null as string | null,
        acceptsBookings: true,
      }))
    }

    return [...restaurants]
      .sort((a, b) => a.display_order - b.display_order || a.restaurant_name.localeCompare(b.restaurant_name))
      .map((item, index) => {
        const staticVenue = branch.dining.venues.find((venue) => venue.name === item.restaurant_name)
        const fallbackPhotos = staticVenue
          ? diningImages[staticVenue.id]
          : Object.values(diningImages)[index % Math.max(1, Object.keys(diningImages).length)]
        const openingHours = typeof item.opening_hours === 'string'
          ? item.opening_hours
          : item.opening_hours?.display
        const legacyHours = [item.open_time, item.close_time].filter(Boolean).join(' – ')
        return {
          id: String(item.restaurant_id),
          name: item.restaurant_name,
          cuisine: item.cuisine_type ?? '',
          description: item.description ?? '',
          hours: openingHours || legacyHours || staticVenue?.hours || '',
          images: item.images.length >= 2 ? item.images : fallbackPhotos ?? ['/images/amenities/restaurant.jpg', '/images/hero-room.jpg'],
          phone: item.phone || branch.contact.phone,
          email: item.email || branch.contact.email,
          menuUrl: item.menu_url,
          menuFileName: item.menu_file_name,
          acceptsBookings: item.accepts_bookings,
        }
      })
  }, [branch, diningImages, restaurants])
  const [active, setActive] = useState(0)
  const [more, setMore] = useState(false)
  const [mobilePhoto, setMobilePhoto] = useState(0)
  const queryRestaurant = searchParams.get('restaurant')
  const queryIndex = venues.findIndex((venue) => venue.id === queryRestaurant)
  const activeIndex = queryIndex >= 0 ? queryIndex : active
  const venue = venues[activeIndex]
  const menu = venue && menus.find(
    (item) =>
      item.hotelSlug === branch.slug &&
      item.venueId === venue.id &&
      (item.kind ?? 'dining') === 'dining'
  )
  const photos = venue?.images.slice(0, 2) ?? []

  function chooseVenue(index: number) {
    setActive(index)
    setMore(false)
    setMobilePhoto(0)
    const params = new URLSearchParams(searchParams.toString())
    params.set('restaurant', venues[index].id)
    router.replace(`${pathname}?${params.toString()}#dining`, { scroll: false })
  }

  function onKey(e: React.KeyboardEvent) {
    if (!venues.length) return
    if (e.key === 'ArrowRight') chooseVenue((activeIndex + 1) % venues.length)
    if (e.key === 'ArrowLeft') chooseVenue((activeIndex - 1 + venues.length) % venues.length)
  }

  return (
    <section id="dining" className="scroll-mt-[var(--header-h,8.5rem)] bg-white py-16 md:py-24">
      <div className="page-inner">
        <div className="mx-auto max-w-[760px] text-center">
          <Reveal>
            <h2 className="section-title">{branch.dining.title}</h2>
          </Reveal>
          <Reveal delay={80}>
            <p className="section-kicker mt-3">{branch.dining.subtitle}</p>
          </Reveal>
          <Reveal delay={160}>
            <p className="section-lead mx-auto mt-6">{diningIntro || branch.dining.intro}</p>
          </Reveal>
        </div>
        <div
          role="tablist"
          aria-label="Dining venues"
          onKeyDown={onKey}
          className="mt-10 flex justify-start gap-6 overflow-x-auto border-b border-border px-1 md:justify-center md:gap-8"
        >
          {venues.map((v, i) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={i === activeIndex}
              tabIndex={i === activeIndex ? 0 : -1}
              onClick={() => chooseVenue(i)}
              className={cn(
                'relative shrink-0 pb-3 text-[15px] font-medium',
                i === activeIndex ? 'text-heading' : 'text-[#8A7A72] hover:text-heading'
              )}
            >
              {v.name}
              {i === activeIndex && (
                <span className="absolute inset-x-2 -bottom-px h-[2px] bg-primary" />
              )}
            </button>
          ))}
        </div>
        {venue && (
          <div key={venue.id} className="mt-10 grid items-start gap-10 lg:grid-cols-[0.9fr_1.1fr]">
            <Reveal>
              <h3 className="font-display text-[32px] leading-tight text-heading">{venue.name}</h3>
              <p className={cn('mt-4 text-[16px] leading-[1.7] text-body', !more && 'line-clamp-4')}>
                {venue.description}
              </p>
              <button
                type="button"
                onClick={() => setMore((v) => !v)}
                className="mt-3 text-[14px] font-medium text-primary underline decoration-primary/40 underline-offset-4"
              >
                {more ? 'Read Less' : 'Read More'}
              </button>
              <p className="mt-4 text-[14px] text-body">
                {[venue.cuisine, venue.hours].filter(Boolean).join(' · ')}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                {venue.acceptsBookings && (
                  <Link
                    href={`/book-table?destination=${branch.slug}&restaurant=${encodeURIComponent(venue.id)}&venue=${encodeURIComponent(venue.name)}${hotelId ? `&hotelId=${hotelId}` : ''}`}
                    className="btn-primary"
                  >
                    Book a Table
                  </Link>
                )}
                {venue.phone && (
                  <a
                    href={`tel:${venue.phone.replace(/[^\d+]/g, '')}`}
                    aria-label={`Call ${venue.name}`}
                    title={`Call ${venue.name}`}
                    className="btn-outline h-11 w-11 p-0 md:h-auto md:w-auto md:gap-2 md:px-5"
                  >
                    <Phone className="h-4 w-4" />
                    <span className="sr-only md:not-sr-only">Call</span>
                  </a>
                )}
                {venue.email && (
                  <a
                    href={`mailto:${venue.email}`}
                    aria-label={`Email ${venue.name}`}
                    title={`Email ${venue.name}`}
                    className="btn-outline h-11 w-11 p-0 md:h-auto md:w-auto md:gap-2 md:px-5"
                  >
                    <Mail className="h-4 w-4" />
                    <span className="sr-only md:not-sr-only">Email</span>
                  </a>
                )}
                {(venue.menuUrl || menu) && (
                  <a href={venue.menuUrl || menu?.url} target="_blank" rel="noopener noreferrer" download={venue.menuFileName || undefined} className="btn-outline">
                    <Download className="mr-2 h-4 w-4" />
                    Download Menu
                  </a>
                )}
              </div>
            </Reveal>
            <Reveal delay={100}>
              <div className="relative overflow-hidden md:hidden">
                <div className="relative h-[300px]">
                  <SafeImage
                    key={photos[mobilePhoto]}
                    src={photos[mobilePhoto] ?? '/images/amenities/restaurant.jpg'}
                    alt={`${venue.name} dining ${mobilePhoto + 1}`}
                    fill
                    unoptimized={photos[mobilePhoto]?.startsWith('https://')}
                    className="object-cover"
                    sizes="100vw"
                  />
                </div>
                {photos.length > 1 && (
                  <>
                    <button type="button" aria-label="Previous restaurant photo" onClick={() => setMobilePhoto((index) => (index - 1 + photos.length) % photos.length)} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-heading shadow">
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button type="button" aria-label="Next restaurant photo" onClick={() => setMobilePhoto((index) => (index + 1) % photos.length)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-heading shadow">
                      <ChevronRight className="h-5 w-5" />
                    </button>
                    <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
                      {photos.map((_, index) => <button key={index} type="button" aria-label={`Show photo ${index + 1}`} onClick={() => setMobilePhoto(index)} className={cn('h-2 w-2 rounded-full', mobilePhoto === index ? 'bg-white' : 'bg-white/50')} />)}
                    </div>
                  </>
                )}
              </div>
              <div className="hidden grid-cols-2 gap-3 md:grid">
                {photos.map((src, index) => (
                  <div key={`${src}-${index}`} className="relative h-[280px] overflow-hidden lg:h-[420px]">
                    <SafeImage
                      key={src}
                      src={src}
                      alt={`${venue.name} ${index + 1}`}
                      fill
                      unoptimized={src.startsWith('https://')}
                      className="object-cover"
                      sizes="28vw"
                    />
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        )}
      </div>
    </section>
  )
}

function Meetings({ branch, image }: { branch: Branch; image: string }) {
  const [open, setOpen] = useState<'venues' | 'highlights' | null>('venues')

  return (
    <section id="meetings" className="pattern-arch scroll-mt-[var(--header-h,8.5rem)] py-16 md:py-24">
      <div className="page-inner">
        <div className="mx-auto max-w-[760px] text-center">
          <Reveal>
            <h2 className="section-title">Meetings &amp; Events</h2>
          </Reveal>
          <Reveal delay={80}>
            <p className="section-kicker mt-3">Banquets &amp; board rooms</p>
          </Reveal>
          <Reveal delay={160}>
            <div className="mt-6">
              <ReadMore text={branch.meetings.intro} />
            </div>
          </Reveal>
          <Reveal delay={220}>
            <Link
              href={`/rfp?destination=${branch.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline mt-8"
            >
              Request For Proposal
            </Link>
          </Reveal>
        </div>
        <div className="mt-12 grid items-stretch gap-0 lg:grid-cols-[1.15fr_0.85fr]">
          <Reveal className="relative min-h-[320px] lg:min-h-[480px]">
            <SafeImage src={image} alt="Meetings at Grand Azure" fill className="object-cover" sizes="55vw" />
          </Reveal>
          <Reveal delay={100} className="relative bg-cream p-6 md:p-8">
            <span className="absolute inset-y-6 right-0 w-px bg-primary" aria-hidden />
            <h3 className="font-display text-[28px] text-heading">Meetings at a Glance</h3>
            <div className="mt-6 space-y-2">
              <Accordion
                title="Venues & Capacity"
                open={open === 'venues'}
                onToggle={() => setOpen(open === 'venues' ? null : 'venues')}
              >
                {branch.meetings.spaces.map((s) => (
                  <li key={s.id} className="border-b border-border py-3 last:border-0">
                    <p className="font-display text-[18px] text-heading">{s.name}</p>
                    <p className="text-[14px] text-body">{s.capacity}</p>
                    <p className="text-[14px] text-body">{s.description}</p>
                  </li>
                ))}
              </Accordion>
              <Accordion
                title="Highlights"
                open={open === 'highlights'}
                onToggle={() => setOpen(open === 'highlights' ? null : 'highlights')}
              >
                {branch.meetings.atAGlance.map((item) => (
                  <li key={item} className="border-b border-border py-2 text-[15px] last:border-0">
                    {item}
                  </li>
                ))}
              </Accordion>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

function Accordion({
  title,
  open,
  onToggle,
  children,
}: {
  title: string
  open: boolean
  onToggle: () => void
  children: React.ReactNode
}) {
  return (
    <div className="border-b border-border">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between py-3 text-left text-[15px] font-medium text-heading focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        {title}
        <ChevronDown className={cn('h-4 w-4 transition-transform', open && 'rotate-180')} />
      </button>
      {open && <ul className="pb-3">{children}</ul>}
    </div>
  )
}

function Offers({ branch, images }: { branch: Branch; images: string[] }) {
  return (
    <section id="offers" className="scroll-mt-[var(--header-h,8.5rem)] bg-white py-16 md:py-24">
      <div className="page-inner">
        <div className="mx-auto max-w-[900px] text-center">
          <Reveal>
            <h2 className="section-title">Special Offers</h2>
          </Reveal>
          <Reveal delay={80}>
            <p className="section-kicker mt-3">Exclusive Hotel Deals</p>
          </Reveal>
          <Reveal delay={160}>
            <p className="section-lead mx-auto mt-5">
              Discover seasonal stays, dining and celebration packages across Grand Azure hotels.
              Find an offer that makes your next visit even more memorable.
            </p>
          </Reveal>
        </div>
        <div className="mt-10 grid gap-8 md:grid-cols-2">
          {branch.offers.map((offer, i) => (
            <Reveal
              key={offer.id}
              delay={i * 90}
              as="article"
              className={cn(
                'hover-lift group overflow-hidden border border-border',
                i % 2 === 0 ? 'bg-cream' : 'bg-white'
              )}
            >
              <div className="px-6 pt-6">
                <span className="text-[12px] uppercase tracking-[0.12em] text-primary">{offer.badge}</span>
                <h3 className="mt-2 font-display text-[22px] text-heading">{offer.title}</h3>
                <p className="mt-3 text-[16px] leading-[1.7] text-body">{offer.description}</p>
              </div>
              <div className="relative mt-5 h-56 overflow-hidden">
                <SafeImage
                  src={images[i % images.length]}
                  alt={offer.title}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  sizes="50vw"
                />
              </div>
              <div className="flex items-center justify-between gap-4 p-6">
                <Link
                  href={`/offers/${offer.id}`}
                  className="text-[14px] font-medium text-heading underline underline-offset-4 hover:text-primary"
                >
                  Read More
                </Link>
                <Link
                  href={`/book?destination=${branch.slug}&offer=${offer.id}`}
                  className="btn-primary"
                >
                  Book Offer
                </Link>
              </div>
            </Reveal>
          ))}
        </div>
        <div className="mt-10 flex justify-center">
          <Link
            href="/offers"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline"
          >
            View More Offers
          </Link>
        </div>
      </div>
    </section>
  )
}

function Wellness({
  branch,
  image,
  slides,
  menus,
}: {
  branch: Branch
  image: string
  slides: { src: string; alt: string }[]
  menus: VenueMenu[]
}) {
  const treatmentMenuId = `${branch.slug}-wellness-treatment-menu`
  const treatmentMenu = menus.find(
    (item) =>
      item.hotelSlug === branch.slug &&
      item.venueId === treatmentMenuId &&
      item.kind === 'wellness'
  )
  const treatmentDetails = branch.wellness.treatments
    .map((treatment) => `${treatment.name} (${treatment.duration}): ${treatment.description}`)
    .join(' ')
  const description =
    `${branch.wellness.description} Our treatment selection includes ${treatmentDetails} ` +
    `After your treatment, unwind with ${branch.wellness.amenities.join(', ')}.`
  const wellnessSlides = [
    { src: image, alt: `${branch.wellness.spaName} treatment room` },
    ...slides,
  ].filter((slide, index, list) => list.findIndex((item) => item.src === slide.src) === index)

  return (
    <section id="wellness" className="scroll-mt-[var(--header-h,8.5rem)] bg-white py-16 md:py-24">
      <div className="page-inner grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <Reveal>
            <p className="eyebrow">{branch.wellness.eyebrow}</p>
          </Reveal>
          <Reveal delay={80}>
            <h2 className="section-title mt-3">
              Welcome to{' '}
              {/health club|wellness/i.test(branch.wellness.spaName)
                ? branch.wellness.spaName
                : `${branch.wellness.spaName} & Health Club`}
            </h2>
          </Reveal>
          <Reveal delay={160}>
            <div className="mt-5">
              <ReadMore text={description} lines={4} />
            </div>
          </Reveal>
          <p className="mt-4 text-[14px] text-body">{branch.wellness.hours}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/book" className="btn-outline">
              Book Appointment
            </Link>
          </div>
          <div className="mt-7 border-t border-border pt-5">
            {treatmentMenu && (
              <a
                href={treatmentMenu.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-[14px] font-medium text-heading hover:text-primary"
              >
                <Download className="h-4 w-4" />
                {branch.wellness.spaName} Treatment Menu
              </a>
            )}
          </div>
        </div>
        <SectionImageCarousel slides={wellnessSlides} delay={120} />
      </div>
    </section>
  )
}

function Weddings({
  branch,
  image,
  slides,
}: {
  branch: Branch
  image: string
  slides: { src: string; alt: string }[]
}) {
  const weddingDescription =
    `${branch.weddings.description} ${branch.weddings.capacity}. ` +
    `Celebration details can include ${branch.weddings.highlights.join(', ').toLowerCase()}.`
  const weddingSlides = [
    { src: image, alt: 'Candlelit celebration table' },
    ...slides,
  ].filter((slide, index, list) => list.findIndex((item) => item.src === slide.src) === index)

  return (
    <section id="weddings" className="scroll-mt-[var(--header-h,8.5rem)] bg-white py-16 md:py-24">
      <div className="page-inner grid items-center gap-12 lg:grid-cols-2">
        <SectionImageCarousel slides={weddingSlides} className="order-1 lg:order-none" />
        <div>
          <Reveal>
            <p className="eyebrow">{branch.weddings.eyebrow}</p>
          </Reveal>
          <Reveal delay={80}>
            <h2 className="section-title mt-3">{branch.weddings.venueName}</h2>
          </Reveal>
          <Reveal delay={160}>
            <div className="mt-5">
              <ReadMore text={weddingDescription} lines={4} />
            </div>
          </Reveal>
          <Link
            href={`/rfp?destination=${branch.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline mt-8"
          >
            Request for Proposal
          </Link>
        </div>
      </div>
    </section>
  )
}

function SectionImageCarousel({
  slides,
  delay = 0,
  className,
}: {
  slides: { src: string; alt: string }[]
  delay?: number
  className?: string
}) {
  const [active, setActive] = useState(0)
  const current = slides[active] ?? slides[0]

  if (!current) return null

  return (
    <Reveal delay={delay} className={cn('mx-auto w-full lg:max-w-[520px]', className)}>
      <div className="relative aspect-[4/3] overflow-hidden lg:aspect-[4/5]">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.src}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0"
          >
            <SafeImage
              src={current.src}
              alt={current.alt}
              fill
              className="object-cover"
              sizes="50vw"
            />
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="mt-3 flex items-center justify-between gap-4">
        <p className="min-w-0 text-[14px] text-body">{current.alt}</p>
        {slides.length > 1 && (
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              aria-label="Previous image"
              onClick={() => setActive((index) => (index - 1 + slides.length) % slides.length)}
              className="flex h-10 w-10 items-center justify-center text-heading hover:bg-cream"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Next image"
              onClick={() => setActive((index) => (index + 1) % slides.length)}
              className="flex h-10 w-10 items-center justify-center text-heading hover:bg-cream"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>
    </Reveal>
  )
}

function Experiences({ branch, items }: { branch: Branch; items: string[] }) {
  const cards = branch.experiences.items
  const [start, setStart] = useState(0)
  const next = () => setStart((s) => (s + 1) % cards.length)
  const prev = () => setStart((s) => (s - 1 + cards.length) % cards.length)
  const shown = [cards[start], cards[(start + 1) % cards.length]].filter(Boolean)

  return (
    <section id="experiences" className="scroll-mt-[var(--header-h,8.5rem)] bg-white py-16 md:py-24">
      <div className="page-inner">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <Reveal>
              <h2 className="section-title">Beyond Your Stay</h2>
            </Reveal>
            <Reveal delay={80}>
              <p className="section-kicker mt-3">{branch.experiences.subtitle}</p>
            </Reveal>
            <Reveal delay={160}>
              <div className="mt-6">
                <ReadMore text={branch.experiences.description} />
              </div>
            </Reveal>
            <Reveal delay={220}>
              <button type="button" onClick={next} className="btn-outline mt-8">
                View More Experiences
              </button>
            </Reveal>
          </div>
          <div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {shown.map((item, i) => {
                const idx = (start + i) % cards.length
                const src = items[idx % items.length]
                return (
                  <article key={item.title + idx} className="group relative aspect-[4/5] overflow-hidden">
                    <SafeImage
                      src={src}
                      alt={item.title}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      sizes="30vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent transition-opacity duration-500 group-hover:opacity-0" />
                    <p className="absolute bottom-5 left-5 font-display text-[22px] text-white transition-opacity duration-500 group-hover:opacity-0">
                      {item.title}
                    </p>
                    <div className="absolute inset-0 flex flex-col justify-start bg-[#5A3A2E]/[0.85] p-6 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                      <h3 className="font-display text-[22px] text-white">{item.title}</h3>
                      <p className="mt-4 text-[15px] leading-relaxed text-white/90">{item.description}</p>
                    </div>
                  </article>
                )
              })}
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                aria-label="Previous experiences"
                onClick={prev}
                className="flex h-10 w-10 items-center justify-center border border-border text-heading hover:bg-heading hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next experiences"
                onClick={next}
                className="flex h-10 w-10 items-center justify-center border border-border text-heading hover:bg-heading hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function Gallery({
  branch,
  items,
}: {
  branch: Branch
  items: { src: string; alt: string; category: GalleryCategory }[]
}) {
  const tabs: Array<'All' | GalleryCategory> = ['All', 'Hotel', 'Rooms', 'Dining', 'Meetings', 'Facilities']
  const [tab, setTab] = useState<(typeof tabs)[number]>('All')
  const [lightbox, setLightbox] = useState<number | null>(null)
  const [visibleCount, setVisibleCount] = useState(GALLERY_PAGE_SIZE)
  const filtered = useMemo(
    () => (tab === 'All' ? items : items.filter((i) => i.category === tab)),
    [items, tab]
  )

  return (
    <section id="gallery" className="scroll-mt-[var(--header-h,8.5rem)] bg-white py-16 md:py-24">
      <div className="page-inner">
        <div className="text-center">
          <Reveal>
            <h2 className="section-title">Gallery</h2>
          </Reveal>
          <Reveal delay={80}>
            <p className="section-kicker mt-3">{branch.city}</p>
          </Reveal>
        </div>
        <div
          role="group"
          aria-label="Gallery categories"
          className="mt-8 flex w-full justify-start gap-5 overflow-x-auto border-b border-border px-1 md:justify-center md:overflow-visible"
        >
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={tab === t}
              onClick={() => {
                setTab(t)
                setVisibleCount(GALLERY_PAGE_SIZE)
                setLightbox(null)
              }}
              className={cn(
                'relative shrink-0 pb-3 text-[14px] font-medium sm:text-[15px]',
                tab === t ? 'text-heading' : 'text-[#8A7A72]'
              )}
            >
              {t}
              {tab === t && <span className="absolute inset-x-1 -bottom-px h-[2px] bg-primary" />}
            </button>
          ))}
        </div>
        <div className="mt-8 grid auto-rows-[200px] grid-cols-1 gap-3 sm:auto-rows-[280px] sm:grid-cols-2 lg:auto-rows-[300px] lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {filtered.slice(0, visibleCount).map((img, i) => (
              <motion.button
                key={`${tab}-${img.src}-${img.alt}`}
                type="button"
                aria-label={`View ${img.alt}`}
                onClick={() => setLightbox(i)}
                layout
                initial={{ opacity: 0, y: 20, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.96 }}
                transition={{ duration: 0.28, delay: Math.min(i * 0.035, 0.2) }}
                className={cn(
                  'group relative overflow-hidden',
                  i % 5 === 0 || i % 5 === 3 ? 'row-span-2' : 'row-span-1'
                )}
              >
                <SafeImage
                  src={img.src}
                  alt={img.alt}
                  fill
                  className="object-cover transition duration-500 group-hover:grayscale"
                  sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                <span className="absolute bottom-3 left-3 font-display text-[16px] text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  {img.alt}
                </span>
              </motion.button>
            ))}
          </AnimatePresence>
        </div>
        {filtered.length > visibleCount && (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => setVisibleCount((count) => Math.min(count + GALLERY_PAGE_SIZE, filtered.length))}
              className="btn-outline min-h-11 min-w-32"
            >
              Load More
            </button>
          </div>
        )}
      </div>
      {lightbox !== null && filtered[lightbox] && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal>
          <button type="button" className="absolute right-6 top-6 text-white" aria-label="Close" onClick={() => setLightbox(null)}>
            <X className="h-6 w-6" />
          </button>
          <div className="relative h-[80vh] w-full max-w-5xl">
            <SafeImage src={filtered[lightbox].src} alt={filtered[lightbox].alt} fill className="object-contain" sizes="90vw" />
          </div>
        </div>
      )}
    </section>
  )
}

function Sustainability({ branch, image }: { branch: Branch; image: string }) {
  return (
    <section id="sustainability" className="scroll-mt-[var(--header-h,8.5rem)] bg-white py-16 md:py-24">
      <div className="page-inner grid items-center gap-12 lg:grid-cols-2">
        <div>
          <Reveal>
            <p className="eyebrow">{branch.sustainability.eyebrow}</p>
          </Reveal>
          <Reveal delay={80}>
            <h2 className="section-title mt-3">{branch.sustainability.heading}</h2>
          </Reveal>
          <Reveal delay={160}>
            <p className="section-lead mt-5 max-w-none">{branch.sustainability.description}</p>
          </Reveal>
          <Link href="#contact" className="btn-outline mt-8">
            Discover More
          </Link>
        </div>
        <Reveal delay={100} as="figure">
          <div className="relative min-h-[360px] overflow-hidden">
            <SafeImage src={image} alt={branch.sustainability.caption} fill className="object-cover" sizes="50vw" />
          </div>
          <figcaption className="mt-3 text-[14px] text-body">{branch.sustainability.caption}</figcaption>
        </Reveal>
      </div>
    </section>
  )
}

function Contact({ branch, mapSrc, hotels }: { branch: Branch; mapSrc: string; hotels: HotelLike[] }) {
  return (
    <section id="contact" className="scroll-mt-[var(--header-h,8.5rem)] bg-white py-16 md:py-24">
      <div className="page-inner grid gap-12 lg:grid-cols-2">
        <div>
          <Reveal>
            <h2 className="section-title">{branch.name}</h2>
          </Reveal>
          <Reveal delay={80}>
            <p className="section-kicker mt-3">{branch.tagline}</p>
          </Reveal>
          <Reveal delay={160}>
            <p className="section-lead mt-5 max-w-none">{branch.intro}</p>
          </Reveal>
          <p className="mt-8 text-[13px] font-medium uppercase tracking-[0.12em] text-primary">Contact Details</p>
          <p className="mt-3 text-[16px] text-body">{branch.contact.address}</p>
          <a
            href={`tel:${branch.contact.phone.replace(/[^\d+]/g, '')}`}
            aria-label={`Call Grand Azure ${branch.city}`}
            className="mt-1 inline-flex items-center gap-2 text-[15px] text-body hover:text-primary"
          >
            <Phone className="h-4 w-4 shrink-0" />
            <span>T: {branch.contact.phone}</span>
          </a>
          {branch.contact.fax && <p className="text-[16px] text-body">F: {branch.contact.fax}</p>}
          <a
            href={`mailto:${branch.contact.email}`}
            aria-label={`Email Grand Azure ${branch.city}`}
            className="mt-1 inline-flex items-center gap-2 text-[15px] text-body hover:text-primary"
          >
            <Mail className="h-4 w-4 shrink-0" />
            <span className="break-all">E: {branch.contact.email}</span>
          </a>
          <div className="mt-8 flex flex-wrap gap-3">
            {branches
              .filter((b) => b.slug !== branch.slug)
              .map((b) => (
                <Link key={b.slug} href={branchHref(b.slug, hotels)} className="btn-outline">
                  Discover {b.city}
                </Link>
              ))}
          </div>
        </div>
        <iframe
          title={`${branch.city} map`}
          src={mapSrc}
          className="h-[280px] w-full border-0 sm:h-[360px] lg:h-[420px]"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    </section>
  )
}
