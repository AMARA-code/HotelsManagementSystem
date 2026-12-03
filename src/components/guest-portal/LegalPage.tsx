import PublicShell from '@/components/guest-portal/PublicShell'
import { getPublicHotels, getViewerContext } from '@/lib/supabase/guest-portal'

export default async function LegalPage({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  const [viewer, hotels] = await Promise.all([getViewerContext(), getPublicHotels()])

  return (
    <PublicShell isAuthenticated={viewer.isAuthenticated} isStaff={viewer.isStaff} hotels={hotels}>
      <article className="mx-auto max-w-[800px] px-6 py-20">
        <p className="font-sans text-[13px] uppercase tracking-[0.22em] text-body">Grand Azure</p>
        <h1 className="mt-3 font-display text-4xl text-heading">{title}</h1>
        <div className="mt-8 space-y-5 text-[16px] leading-[1.7] text-body">{children}</div>
      </article>
    </PublicShell>
  )
}
