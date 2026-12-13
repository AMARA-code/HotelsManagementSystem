'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils/cn'

export default function ReadMore({
  text,
  lines = 3,
  className,
  chevron = false,
}: {
  text: string
  lines?: number
  className?: string
  chevron?: boolean
}) {
  const ref = useRef<HTMLParagraphElement>(null)
  const [open, setOpen] = useState(false)
  const [overflows, setOverflows] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      if (open) return
      setOverflows(el.scrollHeight > el.clientHeight + 1)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [text, lines, open])

  return (
    <div>
      <p
        ref={ref}
        className={cn('section-lead mx-auto', !open && 'line-clamp-3', className)}
        style={!open ? { WebkitLineClamp: lines } : undefined}
      >
        {text}
      </p>
      {(overflows || open) && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={cn(
            'mt-3 inline-flex items-center gap-1 font-medium transition-colors',
            chevron
              ? 'text-[17px] text-primary hover:text-primary-dark'
              : 'text-[14px] text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary'
          )}
        >
          <span>{open ? 'Read Less' : 'Read More'}</span>
          {chevron && (
            <ChevronDown
              aria-hidden="true"
              className={cn('h-4 w-4 transition-transform duration-300', open && 'rotate-180')}
            />
          )}
        </button>
      )}
    </div>
  )
}
