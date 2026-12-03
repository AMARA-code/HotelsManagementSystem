import { Suspense } from 'react'
import PublicShell from '@/components/guest-portal/PublicShell'
import RfpForm from '@/components/guest-portal/RfpForm'
import { getPublicHotels, getViewerContext } from '@/lib/supabase/guest-portal'
import { getBranch } from '@/lib/constants/branches'
import { DEFAULT_BRANCH_SLUG, type BranchSlug } from '@/lib/constants/hotelBranch'

export default async function RfpPage({
  searchParams,
}: {
  searchParams: Promise<{ destination?: string }>
}) {
  const params = await searchParams
  const slug = (params.destination as BranchSlug) || DEFAULT_BRANCH_SLUG
  const branch = getBranch(slug)
  const [viewer, hotels] = await Promise.all([getViewerContext(), getPublicHotels()])

  return (
    <PublicShell isAuthenticated={viewer.isAuthenticated} isStaff={viewer.isStaff} branch={branch} hotels={hotels}>
      <Suspense>
        <RfpForm defaultSlug={slug} />
      </Suspense>
    </PublicShell>
  )
}
