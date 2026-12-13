'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import Reveal from '@/components/guest-portal/Reveal'
import SafeImage from '@/components/ui/SafeImage'
import type { BranchSlug } from '@/lib/constants/hotelBranch'

export type OfferCatalogItem = {
  id: string
  title: string
  description: string
  badge: string
  branchSlug: BranchSlug
  hotelName: string
  photos: [string, string, string]
}

const PAGE_SIZE = 6

export default function OffersCatalog({ offers }: { offers: OfferCatalogItem[] }) {
  const [hotel, setHotel] = useState('')
  const [category, setCategory] = useState('')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  const hotels = useMemo(() => [...new Set(offers.map((offer) => offer.hotelName))], [offers])
  const categories = useMemo(() => [...new Set(offers.map((offer) => offer.badge))], [offers])
  const filteredOffers = useMemo(
    () =>
      offers.filter(
        (offer) =>
          (!hotel || offer.hotelName === hotel) &&
          (!category || offer.badge === category)
      ),
    [category, hotel, offers]
  )

  function resetFilters() {
    setHotel('')
    setCategory('')
    setVisibleCount(PAGE_SIZE)
  }

  return (
    <section className="page-frame bg-white py-12 md:py-16">
      <div className="page-inner">
        <p className="mb-8 text-[14px] text-body">
          <Link href="/" className="hover:text-primary">Home</Link>
          <span className="mx-2">·</span>
          <span>Offers</span>
        </p>

        <div className="mx-auto max-w-[1000px] text-center">
          <Reveal>
            <h1 className="section-title">Special Offers</h1>
          </Reveal>
          <Reveal delay={80}>
            <p className="section-kicker mt-3">Exclusive Hotel Deals</p>
          </Reveal>
          <Reveal delay={160}>
            <p className="section-lead mx-auto mt-6">
              Explore seasonal stays, dining and celebration packages at Grand Azure hotels in
              Karachi, Islamabad and Lahore. Choose a destination and find an offer for your next
              visit.
            </p>
          </Reveal>
          <button type="button" onClick={resetFilters} className="btn-outline mt-8">
            All Offers
          </button>
        </div>

        <div className="mx-auto mt-10 grid max-w-[660px] gap-4 sm:grid-cols-2">
          <label>
            <span className="sr-only">Filter by hotel</span>
            <select
              aria-label="Filter by hotel"
              value={hotel}
              onChange={(event) => {
                setHotel(event.target.value)
                setVisibleCount(PAGE_SIZE)
              }}
              className="guest-input bg-cream"
            >
              <option value="">Select Hotel</option>
              {hotels.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">Filter by category</span>
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(event) => {
                setCategory(event.target.value)
                setVisibleCount(PAGE_SIZE)
              }}
              className="guest-input bg-cream"
            >
              <option value="">Select Category</option>
              {categories.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
        </div>

        {filteredOffers.length ? (
          <div className="mt-12 grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
            {filteredOffers.slice(0, visibleCount).map((offer, index) => (
              <Reveal
                key={offer.id}
                delay={(index % 3) * 80}
                as="article"
                className="hover-lift group flex h-full flex-col overflow-hidden border border-border bg-white"
              >
                <div className="grid aspect-[4/3] grid-cols-3 gap-1 overflow-hidden bg-cream">
                  {offer.photos.map((photo, photoIndex) => (
                    <div key={`${offer.id}-${photoIndex}`} className="img-zoom relative overflow-hidden">
                      <SafeImage
                        src={photo}
                        alt=""
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        sizes="(min-width: 1280px) 25vw, (min-width: 640px) 40vw, 90vw"
                      />
                    </div>
                  ))}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-[12px] font-medium text-primary">
                    Available at {offer.hotelName}
                  </p>
                  <h2 className="mt-2 font-display text-[22px] leading-tight text-heading">
                    {offer.title}
                  </h2>
                  <p className="mt-3 line-clamp-3 text-[16px] leading-[1.7] text-body">
                    {offer.description}
                  </p>
                  <div className="mt-auto flex items-center justify-between gap-3 pt-6">
                    <Link
                      href={`/offers/${offer.id}`}
                      className="text-[14px] font-medium text-heading underline underline-offset-4 hover:text-primary"
                    >
                      Read More
                    </Link>
                    <Link
                      href={`/book?destination=${offer.branchSlug}&offer=${offer.id}`}
                      className="btn-primary whitespace-nowrap"
                    >
                      Book Offer
                    </Link>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        ) : (
          <p className="py-16 text-center text-[16px] text-body">No offers match those filters.</p>
        )}

        {filteredOffers.length > visibleCount && (
          <div className="mt-12 flex justify-center">
            <button type="button" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)} className="btn-outline">
              Load More
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
