'use client'

import { useEffect, useState } from 'react'
import { VeloraPalaceLogo } from '@/components/brand/VeloraPalaceLogo'

const defaultQuips = [
  'Good things take time. Great things take slightly longer.',
  'Straightening the frames on your stay…',
  'Almost there — just ironing the tablecloth.',
  'Summoning your finest experience from the vault…',
]

type VeloraPalaceLoaderProps = {
  subtitle?: string
  quips?: string[]
  variant?: 'full' | 'inline'
}

export default function VeloraPalaceLoader({
  subtitle = 'Preparing your stay…',
  quips = defaultQuips,
  variant = 'full',
}: VeloraPalaceLoaderProps) {
  const [quipIndex, setQuipIndex] = useState(0)

  useEffect(() => {
    const t = setInterval(() => setQuipIndex((i) => (i + 1) % quips.length), 6000)
    return () => clearInterval(t)
  }, [quips])

  const isFull = variant === 'full'

  return (
    <div
      style={{
        ...(isFull
          ? {
              minHeight: 'calc(100vh / var(--page-scale))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              overflow: 'hidden',
            }
          : { position: 'relative', padding: '48px 0' }),
        background: '#FDF9F4',
        width: '100%',
      }}
    >
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <div
          style={{
            position: 'absolute',
            width: 500,
            height: 500,
            borderRadius: '50%',
            left: '-10%',
            bottom: '-10%',
            background: 'radial-gradient(circle, rgba(194,97,12,0.08) 0%, transparent 70%)',
          }}
        />
      </div>

      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          padding: '0 24px',
          margin: isFull ? undefined : '0 auto',
        }}
      >
        <div style={{ position: 'relative', width: 128, height: 128, marginBottom: 8 }}>
          <div
            style={{
              position: 'absolute',
              top: -20,
              left: '50%',
              transform: 'translateX(-50%)',
              display: 'flex',
              gap: 6,
            }}
          >
            {[
              { h: 14, delay: '0ms' },
              { h: 20, delay: '300ms' },
              { h: 14, delay: '600ms' },
            ].map((s, i) => (
              <span
                key={i}
                style={{
                  display: 'block',
                  width: 3,
                  height: s.h,
                  borderRadius: 4,
                  background: 'rgba(194,97,12,0.4)',
                  animation: `grandSteam 1.8s ease-in-out ${s.delay} infinite`,
                  transformOrigin: 'bottom center',
                }}
              />
            ))}
          </div>

          <div style={{ position: 'absolute', inset: 0, animation: 'grandSpin 3s linear infinite' }}>
            <div
              style={{
                position: 'absolute',
                top: 4,
                left: '50%',
                transform: 'translateX(-50%)',
                width: 10,
                height: 10,
                borderRadius: '50%',
                background: '#C2610C',
                boxShadow: '0 0 0 4px rgba(194,97,12,0.18)',
              }}
            />
          </div>

          <div style={{ position: 'absolute', inset: 12, animation: 'grandSpin 2s linear infinite reverse' }}>
            <div
              style={{
                position: 'absolute',
                top: 2,
                left: '50%',
                transform: 'translateX(-50%)',
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: '#E8A96A',
              }}
            />
          </div>

          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 48,
              userSelect: 'none',
              animation: 'grandBob 2s ease-in-out infinite',
            }}
          >
            ☕
          </div>
        </div>

        <div
          style={{
            width: 200,
            margin: '8px 0 20px',
            animation: 'grandFade 0.8s ease-in-out',
          }}
        >
          <VeloraPalaceLogo variant="full" className="h-auto w-full max-w-none" />
        </div>

        <p style={{ fontSize: 13, letterSpacing: '0.08em', color: '#6B5B53', margin: '0 0 16px' }}>
          {subtitle}
        </p>

        <div
          style={{
            width: 180,
            height: 2,
            background: '#EADFD3',
            borderRadius: 99,
            overflow: 'hidden',
            marginBottom: 20,
          }}
        >
          <div
            style={{
              height: '100%',
              width: '40%',
              background: '#C2610C',
              animation: 'grandAzureBar 1.4s ease-in-out infinite',
            }}
          />
        </div>

        <p
          key={quipIndex}
          style={{
            fontSize: 12,
            color: '#B8946A',
            fontStyle: 'italic',
            maxWidth: 280,
            margin: 0,
            animation: 'grandFade 0.5s ease-in-out',
          }}
        >
          &ldquo;{quips[quipIndex]}&rdquo;
        </p>
      </div>

      <style>{`
        @keyframes grandSpin   { to { transform: rotate(360deg); } }
        @keyframes grandBob    { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-7px); } }
        @keyframes grandSteam  { 0%,100% { transform: scaleX(1) translateY(0); opacity:.4; } 50% { transform: scaleX(1.5) translateY(-7px); opacity:.7; } }
        @keyframes grandFade   { from { opacity:0; transform: translateY(4px); } to { opacity:1; transform: translateY(0); } }
        @keyframes grandAzureBar   { 0% { transform: translateX(-100%); } 100% { transform: translateX(350%); } }
      `}</style>
    </div>
  )
}
