import { AlertCircle, RefreshCw } from 'lucide-react'

type ErrorStateProps = {
  message: string
  onRetry?: () => void
}

export default function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div role="alert" className="flex min-h-32 flex-col items-center justify-center gap-2 px-4 py-6 text-center">
      <AlertCircle className="h-5 w-5 text-rose-600" />
      <p className="text-sm font-medium text-rose-800">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 inline-flex items-center gap-1.5 rounded-md border border-warm-300 px-2.5 py-1.5 text-xs font-medium text-warm-800 hover:bg-warm-100"
        >
          <RefreshCw className="h-3 w-3" />
          Try again
        </button>
      )}
    </div>
  )
}
