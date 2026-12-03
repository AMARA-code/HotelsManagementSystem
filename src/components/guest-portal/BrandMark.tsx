import { cn } from '@/lib/utils/cn'
import { VeloraPalaceLogo } from '@/components/brand/VeloraPalaceLogo'

type BrandMarkProps = {
  compact?: boolean
  stacked?: boolean
  className?: string
}

export default function BrandMark({ compact = false, stacked = false, className }: BrandMarkProps) {
  if (compact) {
    return <VeloraPalaceLogo variant="icon" className={cn('h-9 w-9', className)} />
  }
  if (stacked) {
    return <VeloraPalaceLogo variant="stacked" className={cn('h-14 w-auto', className)} />
  }
  return <VeloraPalaceLogo variant="full" className={cn('h-11 w-auto', className)} />
}
