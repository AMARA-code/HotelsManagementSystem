'use client'

import Image, { type ImageProps } from 'next/image'
import { useState } from 'react'
import { cn } from '@/lib/utils/cn'

const FALLBACK = '/images/rooms/standard-room.jpg'

type SafeImageProps = Omit<ImageProps, 'src' | 'alt'> & {
  src: string
  alt: string
  fallbackSrc?: string
}

export default function SafeImage({
  src,
  alt,
  fallbackSrc = FALLBACK,
  className,
  onError,
  ...rest
}: SafeImageProps) {
  const [current, setCurrent] = useState(src)

  return (
    <Image
      {...rest}
      src={current}
      alt={alt}
      className={cn(className)}
      onError={(e) => {
        if (current !== fallbackSrc) setCurrent(fallbackSrc)
        onError?.(e)
      }}
    />
  )
}
