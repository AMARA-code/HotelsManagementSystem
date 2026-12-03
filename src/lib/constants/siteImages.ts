/**
 * I will replace images later by editing only this file.
 * Maps every image slot, per branch and per section, to files that already exist in /public/images.
 * Placeholder filenames contain spaces and are URL-encoded here.
 */

import type { Branch } from '@/lib/constants/branches'

export type GalleryCategory = 'Hotel' | 'Rooms' | 'Dining' | 'Meetings' | 'Facilities'

const ph = (file: string) => `/images/placeholders/${encodeURIComponent(file)}`

const A = {
  hall: '/images/amenities/conference-hall.jpg',
  gym: '/images/amenities/fitness-cente.jpg',
  restaurant: '/images/amenities/restaurant.jpg',
  spa: '/images/amenities/spa.jpg',
  pool: '/images/amenities/swimming-pool.jpg',
}

const C = {
  1: '/images/carosoule/hero-1.jpg',
  2: '/images/carosoule/hero-2.jpg',
  3: '/images/carosoule/hero-3.jpg',
  4: '/images/carosoule/hero-4.jpg',
  5: '/images/carosoule/hero-5.jpg',
}

const H = {
  khiHero: '/images/hotels/karachi-hero.jpg',
  khiLobby: '/images/hotels/karachi-lobby.jpg',
  khiPool: '/images/hotels/karachi-pool.jpg',
  isbHero: '/images/hotels/islamabad-hero.jpg',
  isbLobby: '/images/hotels/islamabad-lobby.jpg',
  lhrHero: '/images/hotels/lahore-hero.jpg',
  lhrLobby: '/images/hotels/lahore-lobby.jpg',
}

const R = {
  garden: '/images/rooms/deluxe-garden-view.jpg',
  sea: '/images/rooms/deluxe-sea-view.jpg',
  executive: '/images/rooms/executive-suite.jpg',
  honeymoon: '/images/rooms/honeymoon-suite.jpg',
  margalla: '/images/rooms/margalla-view-deluxe.jpg',
  presidential: '/images/rooms/presidential-suite.jpg',
  standard: '/images/rooms/standard-room.jpg',
}

const heroRoom = '/images/hero-room.jpg'
const thumb1 = '/images/hero-room-thumb-1.jpg'
const thumb2 = '/images/hero-room-thumb-2.jpg'

export type BranchImages = {
  hero: string
  lobby: string
  card: string
  heroSlides: string[]
  rooms: Record<string, string>
  dining: Record<string, [string, string]>
  offers: string[]
  wellness: string
  meetings: string
  weddings: string
  experiences: [string, string]
  experienceItems: string[]
  gallery: { src: string; alt: string; category: GalleryCategory }[]
  sustainability: string
}

export const siteImages: Record<Branch['slug'], BranchImages> = {
  karachi: {
    hero: H.khiHero,
    lobby: H.khiLobby,
    card: H.khiHero,
    heroSlides: [H.khiHero, C[1], C[2], heroRoom, C[3]],
    rooms: {
      'khi-deluxe': R.garden,
      'khi-premier-sea': R.sea,
      'khi-executive': R.executive,
      'khi-family': R.honeymoon,
      'khi-presidential': R.presidential,
    },
    dining: {
      'khi-seasalt': [A.restaurant, H.khiPool],
      'khi-dastarkhwan': [ph('WhatsApp Image 2025-09-12 at 6.27.52 AM.jpeg'), ph('WhatsApp Image 2025-09-12 at 6.30.04 AM.jpeg')],
      'khi-chai': [ph('WhatsApp Image 2025-09-12 at 7.29.49 AM.jpeg'), ph('WhatsApp Image 2025-09-12 at 7.29.50 AM.jpeg')],
    },
    offers: [
      H.khiPool,
      C[4],
      ph('WhatsApp Image 2025-09-12 at 5.33.24 AM.jpeg'),
      ph('WhatsApp Image 2025-09-12 at 5.39.21 AM.jpeg'),
    ],
    wellness: A.spa,
    meetings: A.hall,
    weddings: ph('WhatsApp Image 2025-09-12 at 8.08.21 AM.jpeg'),
    experiences: [H.khiLobby, C[5]],
    experienceItems: [H.khiPool, thumb1, C[1], ph('WhatsApp Image 2025-09-07 at 6.10.44 AM.jpeg')],
    gallery: [
      { src: H.khiHero, alt: 'Hotel exterior at dusk', category: 'Hotel' },
      { src: H.khiLobby, alt: 'Grand lobby', category: 'Hotel' },
      { src: R.sea, alt: 'Premier Sea View Room', category: 'Rooms' },
      { src: R.presidential, alt: 'Presidential Suite living area', category: 'Rooms' },
      { src: A.restaurant, alt: 'Sea Salt Grill', category: 'Dining' },
      { src: ph('WhatsApp Image 2025-09-12 at 7.29.49 AM.jpeg'), alt: 'High tea at Chai Wala Lounge', category: 'Dining' },
      { src: A.hall, alt: 'Grand Azure Grand Ballroom', category: 'Meetings' },
      { src: H.khiPool, alt: 'Infinity pool', category: 'Facilities' },
      { src: A.spa, alt: 'Sukoon Spa treatment room', category: 'Facilities' },
    ],
    sustainability: ph('WhatsApp Image 2025-09-12 at 4.00.15 AM.jpeg'),
  },
  islamabad: {
    hero: H.isbHero,
    lobby: H.isbLobby,
    card: H.isbHero,
    heroSlides: [H.isbHero, C[2], C[4], heroRoom, C[5]],
    rooms: {
      'isb-deluxe': R.garden,
      'isb-hills': R.margalla,
      'isb-club': R.standard,
      'isb-diplomat': R.executive,
      'isb-presidential': R.presidential,
    },
    dining: {
      'isb-terrace': [H.isbLobby, A.restaurant],
      'isb-saffron': [ph('WhatsApp Image 2025-09-12 at 6.34.19 AM.jpeg'), ph('WhatsApp Image 2025-09-12 at 6.37.50 AM.jpeg')],
      'isb-pine': [ph('WhatsApp Image 2025-09-12 at 7.21.59 AM.jpeg'), ph('WhatsApp Image 2025-09-12 at 7.22.00 AM.jpeg')],
    },
    offers: [
      H.isbLobby,
      C[3],
      ph('WhatsApp Image 2025-09-12 at 5.42.53 AM.jpeg'),
      ph('WhatsApp Image 2025-09-12 at 5.45.39 AM.jpeg'),
    ],
    wellness: A.spa,
    meetings: A.hall,
    weddings: ph('WhatsApp Image 2025-09-12 at 8.08.22 AM.jpeg'),
    experiences: [H.isbHero, C[1]],
    experienceItems: [A.pool, thumb2, C[2], ph('WhatsApp Image 2025-09-07 at 6.12.46 AM.jpeg')],
    gallery: [
      { src: H.isbHero, alt: 'Hotel and gardens', category: 'Hotel' },
      { src: H.isbLobby, alt: 'Landscaped gardens', category: 'Hotel' },
      { src: R.margalla, alt: 'Margalla View Room', category: 'Rooms' },
      { src: R.executive, alt: 'Diplomat Suite', category: 'Rooms' },
      { src: ph('WhatsApp Image 2025-09-12 at 6.34.19 AM.jpeg'), alt: 'Saffron Table', category: 'Dining' },
      { src: A.restaurant, alt: 'Margalla Terrace', category: 'Dining' },
      { src: A.hall, alt: 'Grand Azure Grand Hall', category: 'Meetings' },
      { src: A.pool, alt: 'Outdoor pool', category: 'Facilities' },
      { src: A.spa, alt: 'Margalla Spa', category: 'Facilities' },
    ],
    sustainability: ph('WhatsApp Image 2025-09-12 at 4.10.08 AM.jpeg'),
  },
  lahore: {
    hero: H.lhrHero,
    lobby: H.lhrLobby,
    card: H.lhrHero,
    heroSlides: [H.lhrHero, C[3], C[5], heroRoom, C[1]],
    rooms: {
      'lhr-deluxe': R.standard,
      'lhr-courtyard': R.garden,
      'lhr-heritage': R.honeymoon,
      'lhr-family': R.garden,
      'lhr-royal': R.presidential,
    },
    dining: {
      'lhr-haveli': [A.restaurant, ph('WhatsApp Image 2025-09-12 at 6.40.46 AM.jpeg')],
      'lhr-anarkali': [ph('WhatsApp Image 2025-09-12 at 6.42.45 AM.jpeg'), ph('WhatsApp Image 2025-09-12 at 7.25.53 AM.jpeg')],
      'lhr-chai': [ph('WhatsApp Image 2025-09-12 at 7.38.27 AM.jpeg'), ph('WhatsApp Image 2025-09-12 at 7.39.01 AM.jpeg')],
    },
    offers: [
      H.lhrLobby,
      C[2],
      ph('WhatsApp Image 2025-09-12 at 5.48.46 AM.jpeg'),
      ph('WhatsApp Image 2025-09-12 at 5.57.28 AM.jpeg'),
    ],
    wellness: A.spa,
    meetings: A.hall,
    weddings: ph('WhatsApp Image 2025-09-12 at 8.10.17 AM.jpeg'),
    experiences: [H.lhrLobby, C[4]],
    experienceItems: [A.gym, thumb1, C[3], ph('WhatsApp Image 2025-09-07 at 6.15.37 AM.jpeg')],
    gallery: [
      { src: H.lhrHero, alt: 'Hotel facade', category: 'Hotel' },
      { src: H.lhrLobby, alt: 'Courtyard garden and fountain', category: 'Hotel' },
      { src: R.garden, alt: 'Courtyard Room', category: 'Rooms' },
      { src: R.presidential, alt: 'Royal Suite', category: 'Rooms' },
      { src: A.restaurant, alt: 'Haveli Kitchen', category: 'Dining' },
      { src: ph('WhatsApp Image 2025-09-12 at 7.38.27 AM.jpeg'), alt: 'Courtyard Chai House', category: 'Dining' },
      { src: A.hall, alt: 'Grand Azure Durbar Hall', category: 'Meetings' },
      { src: A.pool, alt: 'Indoor pool', category: 'Facilities' },
      { src: A.spa, alt: 'Gulab Spa hammam', category: 'Facilities' },
    ],
    sustainability: ph('WhatsApp Image 2025-09-12 at 4.10.09 AM.jpeg'),
  },
}

export function getBranchImages(slug: Branch['slug']): BranchImages {
  return siteImages[slug]
}

export const homeFeaturedOffers = [
  { src: H.khiHero, city: 'Karachi' },
  { src: H.isbHero, city: 'Islamabad' },
  { src: H.lhrHero, city: 'Lahore' },
]
