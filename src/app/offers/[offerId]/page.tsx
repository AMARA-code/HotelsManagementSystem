import { notFound } from 'next/navigation'
import OfferDetail from '@/components/guest-portal/OfferDetail'
import PublicShell from '@/components/guest-portal/PublicShell'
import { branches } from '@/lib/constants/branches'
import { branchHref, findHotelForBranch } from '@/lib/constants/hotelBranch'
import { getBranchImages } from '@/lib/constants/siteImages'
import { getPublicHotels, getViewerContext } from '@/lib/supabase/guest-portal'

export default async function OfferDetailPage({
  params,
}: {
  params: Promise<{ offerId: string }>
}) {
  const { offerId } = await params
  const match = branches
    .flatMap((branch) => branch.offers.map((offer) => ({ branch, offer })))
    .find((entry) => entry.offer.id === offerId)

  if (!match) notFound()

  const { branch, offer } = match
  const [viewer, hotels] = await Promise.all([getViewerContext(), getPublicHotels()])
  const hotel = findHotelForBranch(hotels, branch.slug)
  const imageSet = getBranchImages(branch.slug)
  const offerIndex = branch.offers.findIndex((item) => item.id === offer.id)
  const imageCount = imageSet.offers.length
  const photos: [string, string, string] = [
    imageSet.offers[offerIndex % imageCount],
    imageSet.offers[(offerIndex + 1) % imageCount],
    imageSet.offers[(offerIndex + 2) % imageCount],
  ]
  const bookingParams = new URLSearchParams({
    destination: branch.slug,
    offer: offer.id,
  })
  if (hotel) bookingParams.set('hotelId', String(hotel.hotel_id))
  const bookingHref = `/book?${bookingParams.toString()}`
  const offerCount = branch.offers.length
  const previousOffer = branch.offers[(offerIndex - 1 + offerCount) % offerCount]
  const nextOffer = branch.offers[(offerIndex + 1) % offerCount]

  return (
    <PublicShell isAuthenticated={viewer.isAuthenticated} isStaff={viewer.isStaff} hotels={hotels}>
      <OfferDetail
        branch={branch}
        offer={offer}
        photos={photos}
        hotelImage={imageSet.card}
        hotelHref={branchHref(branch.slug, hotels)}
        bookingHref={bookingHref}
        previousOffer={previousOffer}
        nextOffer={nextOffer}
      />
    </PublicShell>
  )
}
