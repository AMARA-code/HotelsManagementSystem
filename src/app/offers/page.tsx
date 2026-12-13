import PublicShell from '@/components/guest-portal/PublicShell'
import OffersCatalog, { type OfferCatalogItem } from '@/components/guest-portal/OffersCatalog'
import { branches } from '@/lib/constants/branches'
import { getBranchImages } from '@/lib/constants/siteImages'
import { getPublicHotels, getViewerContext } from '@/lib/supabase/guest-portal'

export default async function OffersPage() {
  const [viewer, hotels] = await Promise.all([getViewerContext(), getPublicHotels()])
  const offers: OfferCatalogItem[] = branches.flatMap((branch) => {
    const images = getBranchImages(branch.slug)

    return branch.offers.map((offer, index) => {
      const count = images.offers.length
      const photos: [string, string, string] = [
        images.offers[index % count],
        images.offers[(index + 1) % count],
        images.offers[(index + 2) % count],
      ]

      return {
        ...offer,
        branchSlug: branch.slug,
        hotelName: branch.name,
        photos,
      }
    })
  })

  return (
    <PublicShell isAuthenticated={viewer.isAuthenticated} isStaff={viewer.isStaff} hotels={hotels}>
      <OffersCatalog offers={offers} />
    </PublicShell>
  )
}
