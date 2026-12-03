import { Suspense } from 'react'
import PublicShell from '@/components/guest-portal/PublicShell'
import BookTableForm from '@/components/guest-portal/BookTableForm'
import { getPublicHotels, getViewerContext } from '@/lib/supabase/guest-portal'
import { getBranch } from '@/lib/constants/branches'
import { DEFAULT_BRANCH_SLUG, type BranchSlug } from '@/lib/constants/hotelBranch'

export default async function BookTablePage({
  searchParams,
}: {
  searchParams: Promise<{ destination?: string; venue?: string }>
}) {
  const params = await searchParams
  const slug = (params.destination as BranchSlug) || DEFAULT_BRANCH_SLUG
  const branch = getBranch(slug)
  const [viewer, hotels] = await Promise.all([getViewerContext(), getPublicHotels()])

  return (
    <PublicShell isAuthenticated={viewer.isAuthenticated} isStaff={viewer.isStaff} branch={branch} hotels={hotels}>
      <Suspense>
        <BookTableForm defaultSlug={slug} defaultVenue={params.venue} />
      </Suspense>
    </PublicShell>
  )
}
