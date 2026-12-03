'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils/cn'

export default function ReadMore({
  text,
  lines = 3,
  className,
}: {
  text: string
  lines?: number
  className?: string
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
          className="mt-3 text-[14px] font-medium text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary"
        >
          {open ? 'Read Less' : 'Read More'}
        </button>
      )}
    </div>
  )
}
