import type { ComponentType, ReactNode } from 'react'

type EmptyStateProps = {
  title: string
  description?: string
  icon?: ComponentType<{ className?: string }>
  action?: ReactNode
}

export default function EmptyState({ title, description, icon: Icon, action }: EmptyStateProps) {
  return (
    <div className="flex min-h-36 flex-col items-center justify-center gap-2 px-4 py-8 text-center">
      {Icon && (
        <span className="mb-1 flex h-9 w-9 items-center justify-center rounded-full bg-warm-100 text-warm-600">
          <Icon className="h-4 w-4" />
        </span>
      )}
      <p className="text-sm font-semibold text-warm-800">{title}</p>
      {description && <p className="max-w-md text-xs text-warm-600">{description}</p>}
      {action}
    </div>
  )
}
