'use client'

import BrandMark from '@/components/guest-portal/BrandMark'

type VeloraPalaceLoaderProps = {
  subtitle?: string
  variant?: 'full' | 'inline'
}

export default function VeloraPalaceLoader({
  subtitle,
  variant = 'full',
}: VeloraPalaceLoaderProps) {
  const isFull = variant === 'full'

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex w-full items-center justify-center bg-[#f7f6f3]"
      style={{
        minHeight: isFull ? 'calc(100vh / var(--page-scale))' : undefined,
        padding: isFull ? undefined : '48px 0',
      }}
    >
      <div className="flex flex-col items-center gap-4 px-6 text-center">
        <BrandMark className="grand-azure-loader-logo h-auto w-44 max-w-[70vw]" />
        {subtitle && <p className="text-[13px] tracking-wide text-[#75685e]">{subtitle}</p>}
      </div>
      <style>{`
        @keyframes grandAzureLogoPulse {
          0%, 100% { opacity: 0.35; transform: scale(0.97); }
          50% { opacity: 1; transform: scale(1); }
        }
        .grand-azure-loader-logo {
          animation: grandAzureLogoPulse 1.8s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .grand-azure-loader-logo { animation: none; opacity: 1; }
        }
      `}</style>
    </div>
  )
}
