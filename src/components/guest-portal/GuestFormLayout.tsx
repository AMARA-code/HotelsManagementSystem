import type { ReactNode } from 'react'

export default function GuestFormLayout({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: ReactNode
}) {
  return (
    <section className="bg-white px-4 py-10 sm:px-8 sm:py-14">
      <div className="mx-auto max-w-[1100px]">
        <h1 className="text-center font-display text-[40px] text-heading">{title}</h1>
        {subtitle ? <p className="mt-2 text-center text-[14px] text-body">{subtitle}</p> : null}
        <div className="mt-10">{children}</div>
      </div>
    </section>
  )
}
