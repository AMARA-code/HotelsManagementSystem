import { branches, getBranch, type Branch } from '@/lib/constants/branches'

export type BranchSlug = Branch['slug']

export const LAST_BRANCH_KEY = 'grand-azure-last-branch'
export const DEFAULT_BRANCH_SLUG: BranchSlug = 'islamabad'

export type HotelLike = {
  hotel_id: number
  hotel_name?: string | null
  city?: string | null
}

export function hotelToBranchSlug(hotel: HotelLike): BranchSlug | undefined {
  const hay = `${hotel.city ?? ''} ${hotel.hotel_name ?? ''}`.toLowerCase()
  if (hay.includes('karachi') || hay.includes('clifton')) return 'karachi'
  if (hay.includes('islamabad') || hay.includes('margalla') || hay.includes('isb')) return 'islamabad'
  if (hay.includes('lahore') || hay.includes('gulberg')) return 'lahore'
  return undefined
}

export function branchForHotel(hotel: HotelLike): Branch | undefined {
  const slug = hotelToBranchSlug(hotel)
  return slug ? getBranch(slug) : undefined
}

export function findHotelForBranch<T extends HotelLike>(hotels: T[], slug: BranchSlug): T | undefined {
  return hotels.find((h) => hotelToBranchSlug(h) === slug)
}

export function hotelHref(hotel: HotelLike): string {
  return `/hotels/${hotel.hotel_id}`
}

export function branchHref(slug: BranchSlug, hotels?: HotelLike[]): string {
  if (slug === DEFAULT_BRANCH_SLUG) return '/'
  if (hotels?.length) {
    const hotel = findHotelForBranch(hotels, slug)
    if (hotel) return hotelHref(hotel)
  }
  return `/hotels/${slug}`
}

export function parseHotelParam(param: string): { hotelId?: number; slug?: BranchSlug } {
  const asNum = Number(param)
  if (Number.isInteger(asNum) && asNum > 0) return { hotelId: asNum }
  const slug = param.toLowerCase() as BranchSlug
  if (slug === 'karachi' || slug === 'islamabad' || slug === 'lahore') return { slug }
  return {}
}

export { branches, getBranch }
