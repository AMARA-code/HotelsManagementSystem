import { cn } from '@/lib/utils/cn'

export const GRAND_AZURE_LOGO_SRC = '/grand-azure-logo-premium.svg'
export const GRAND_AZURE_ICON_SRC = '/grand-azure-icon-premium.svg'

type VeloraPalaceLogoProps = {
  variant?: 'full' | 'icon' | 'stacked'
  className?: string
  width?: number
}

export function VeloraPalaceLogo({ variant = 'full', className, width }: VeloraPalaceLogoProps) {
  const icon = variant === 'icon'
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={icon ? GRAND_AZURE_ICON_SRC : GRAND_AZURE_LOGO_SRC}
      alt="Grand Azure"
      width={width}
      className={cn(
        'object-contain',
        icon ? 'h-9 w-9' : variant === 'stacked' ? 'h-14 w-auto max-w-[11rem]' : 'h-11 w-auto max-w-[11rem]',
        className,
      )}
    />
  )
}

export default VeloraPalaceLogo
