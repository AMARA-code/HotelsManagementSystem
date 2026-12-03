import { redirect } from 'next/navigation'

export default async function RestaurantPage({
  searchParams,
}: {
  searchParams: Promise<{ destination?: string; venue?: string }>
}) {
  const params = await searchParams
  const q = new URLSearchParams()
  if (params.destination) q.set('destination', params.destination)
  if (params.venue) q.set('venue', params.venue)
  redirect(`/book-table${q.toString() ? `?${q}` : ''}`)
}
