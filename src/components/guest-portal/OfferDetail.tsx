import Link from 'next/link'
import SafeImage from '@/components/ui/SafeImage'
import type { Branch, Offer } from '@/lib/constants/branches'

export default function OfferDetail({
  branch,
  offer,
  photos,
  hotelImage,
  hotelHref,
  bookingHref,
  previousOffer,
  nextOffer,
}: {
  branch: Branch
  offer: Offer
  photos: [string, string, string]
  hotelImage: string
  hotelHref: string
  bookingHref: string
  previousOffer: Offer
  nextOffer: Offer
}) {
  return (
    <div className="page-frame bg-white">
      <section className="py-10 md:py-16">
        <div className="page-inner">
          <p className="text-[14px] text-body">
            <Link href="/" className="hover:text-primary">Home</Link>
            <span className="mx-2">·</span>
            <Link href="/offers" className="hover:text-primary">Offers</Link>
            <span className="mx-2">·</span>
            <span>{offer.title}</span>
          </p>

          <div className="mt-8 grid gap-3 md:grid-cols-[1.35fr_1fr]">
            <div className="img-zoom relative aspect-[4/3] overflow-hidden md:row-span-2 md:aspect-auto">
              <SafeImage src={photos[0]} alt={offer.title} fill className="object-cover" sizes="65vw" />
            </div>
            <div className="img-zoom relative aspect-[16/9] overflow-hidden">
              <SafeImage src={photos[1]} alt="" fill className="object-cover" sizes="35vw" />
            </div>
            <div className="img-zoom relative aspect-[16/9] overflow-hidden">
              <SafeImage src={photos[2]} alt="" fill className="object-cover" sizes="35vw" />
            </div>
          </div>

          <div className="mx-auto mt-12 max-w-[1000px] text-center">
            <p className="text-[12px] font-medium text-primary">Available at {branch.name}</p>
            <h1 className="section-title mt-3">{offer.title}</h1>
            <p className="section-kicker mt-4">{offer.badge}</p>
            <p className="section-lead mx-auto mt-6">{offer.description}</p>
            <Link href={bookingHref} className="btn-primary mt-8">
              Book Offer
            </Link>
          </div>
        </div>
      </section>

      <section className="border-t border-border py-12 md:py-16">
        <div className="page-inner">
          <h2 className="section-title text-center">Offer available at this hotel</h2>
          <article className="mx-auto mt-8 grid max-w-[1200px] overflow-hidden border border-border md:grid-cols-2">
            <div className="img-zoom relative aspect-[4/3] overflow-hidden md:aspect-auto">
              <SafeImage src={hotelImage} alt={branch.name} fill className="object-cover" sizes="50vw" />
            </div>
            <div className="flex flex-col justify-center bg-cream p-6 sm:p-8">
              <p className="text-[12px] font-medium text-primary">{branch.city}</p>
              <h3 className="mt-2 font-display text-[22px] text-heading">{branch.name}</h3>
              <p className="mt-4 text-[16px] leading-[1.7] text-body">{branch.intro}</p>
              <div className="mt-6 flex flex-wrap items-center gap-6">
                <Link
                  href={hotelHref}
                  className="text-[14px] font-medium text-heading underline underline-offset-4 hover:text-primary"
                >
                  Visit Hotel
                </Link>
                <Link href={bookingHref} className="btn-primary">
                  Book Offer
                </Link>
              </div>
            </div>
          </article>

          <nav aria-label="Offer navigation" className="mt-10 flex items-center justify-between border-y border-border py-4 text-[14px]">
            <Link href={`/offers/${previousOffer.id}`} className="text-primary hover:text-primary-dark">
              Previous Offer
            </Link>
            <Link href="/offers" className="text-heading hover:text-primary">
              Back to the list
            </Link>
            <Link href={`/offers/${nextOffer.id}`} className="text-primary hover:text-primary-dark">
              Next Offer
            </Link>
          </nav>
        </div>
      </section>
    </div>
  )
}
