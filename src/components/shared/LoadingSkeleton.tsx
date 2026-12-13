type LoadingSkeletonProps = {
  rows?: number
  className?: string
}

export default function LoadingSkeleton({ rows = 4, className = '' }: LoadingSkeletonProps) {
  return (
    <div aria-label="Loading" aria-busy="true" className={`space-y-2 p-3 ${className}`}>
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="h-9 animate-pulse rounded-md bg-warm-100"
        />
      ))}
    </div>
  )
}
