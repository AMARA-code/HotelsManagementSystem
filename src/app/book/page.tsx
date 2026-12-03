import { Suspense } from 'react'
import PublicShell from '@/components/guest-portal/PublicShell'
import BookExperience from '@/components/guest-portal/BookExperience'
import StayBookingBoard from '@/components/guest-portal/StayBookingBoard'
import {
  getPublicHotels,
  getPublicRatePlans,
  getPublicRoomTypes,
  getSeasonalPricingHighlights,
  getViewerContext,
} from '@/lib/supabase/guest-portal'
import { getBranch } from '@/lib/constants/branches'
import { DEFAULT_BRANCH_SLUG, findHotelForBranch, type BranchSlug } from '@/lib/constants/hotelBranch'
import VeloraPalaceLoader from '@/components/ui/VeloraPalaceLoader'

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ destination?: string; hotelId?: string }>
}) {
  const params = await searchParams
  const [viewer, hotels, roomTypes, seasonalPricing, ratePlans] = await Promise.all([
    getViewerContext(),
    getPublicHotels(),
    getPublicRoomTypes(),
    getSeasonalPricingHighlights(),
    getPublicRatePlans(),
  ])
  const slug = ((params.destination as BranchSlug) || DEFAULT_BRANCH_SLUG)
  const branch = getBranch(slug) ?? getBranch(DEFAULT_BRANCH_SLUG)
  const hotel = findHotelForBranch(hotels, slug)

  return (
    <PublicShell isAuthenticated={viewer.isAuthenticated} isStaff={viewer.isStaff} branch={branch} hotels={hotels}>
      <StayBookingBoard
        hotels={hotels}
        roomTypes={roomTypes}
        defaultSlug={slug}
        defaultHotelId={hotel?.hotel_id ?? (params.hotelId ? Number(params.hotelId) : undefined)}
      />
      <section className="mx-auto w-full max-w-7xl space-y-8 px-4 pb-16 sm:px-6 lg:px-8">
        <Suspense fallback={<VeloraPalaceLoader variant="inline" />}>
          <BookExperience
            showCatalog={false}
            hotels={hotels}
            roomTypes={roomTypes}
            seasonalPricing={seasonalPricing}
            ratePlans={ratePlans}
            userEmail={viewer.userEmail}
            isAuthenticated={viewer.isAuthenticated}
          />
        </Suspense>
      </section>
    </PublicShell>
  )
}
