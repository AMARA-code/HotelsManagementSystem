'use client'

import type { ReactNode } from 'react'

type AuthShellProps = {
  eyebrow: string
  title: string
  description: string
  children: ReactNode
}

export default function AuthShell({
  eyebrow,
  title,
  description,
  children,
}: AuthShellProps) {
  return (
    <main
      className="relative flex min-h-screen items-center justify-center overflow-x-hidden bg-cover bg-center bg-no-repeat px-4 py-8 sm:px-6 sm:py-10"
      style={{
        backgroundImage:
          "linear-gradient(180deg, rgba(42, 28, 20, 0.3) 0%, rgba(42, 28, 20, 0.42) 100%), url('/images/hotels/islamabad-hero.jpg')",
      }}
    >
      <div className="relative z-10 mx-auto w-full max-w-[720px]">
        <section className="min-w-0 rounded-[26px] border border-white/45 bg-[#fffaf2]/60 px-5 py-5 shadow-[0_24px_70px_rgba(42,28,20,0.28)] backdrop-blur-xl sm:rounded-[30px] sm:px-9 sm:py-6">
          <div className="mb-5 space-y-2 sm:mb-6">
            <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[#805a3d]">
              {eyebrow}
            </p>
            <h1 className="font-display text-3xl leading-tight text-[#49352b] sm:text-4xl">
              {title}
            </h1>
            <p className="max-w-md text-sm leading-6 text-[#75685e]">
              {description}
            </p>
          </div>
          {children}
          <p className="mt-5 text-center text-[11px] text-[#75685e]">
            Secure access · Grand Azure Hotel Group
          </p>
        </section>
      </div>
    </main>
  )
}
