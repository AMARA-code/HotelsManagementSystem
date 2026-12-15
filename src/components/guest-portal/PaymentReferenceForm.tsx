'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

type PaymentReferenceFormProps = {
  bookingId: number
  amountLabel: string
}

export default function PaymentReferenceForm({
  bookingId,
  amountLabel,
}: PaymentReferenceFormProps) {
  const router = useRouter()
  const [transactionId, setTransactionId] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const reference = transactionId.trim()
    if (reference.length < 3 || reference.length > 120) {
      toast.error('Enter a payment reference between 3 and 120 characters')
      return
    }

    setIsSubmitting(true)
    try {
      const response = await fetch('/api/bookings/payment-reference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId, transactionId: reference }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Could not submit payment reference')

      toast.success('Payment reference submitted for admin verification')
      setTransactionId('')
      router.refresh()
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Could not submit payment reference')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-3 rounded-xl border border-orange-200 bg-orange-50/70 p-4">
      <p className="text-sm font-semibold text-warm-900">Paid online? Submit your payment reference</p>
      <p className="mt-1 text-xs leading-relaxed text-warm-600">
        Amount due: <span className="font-semibold">{amountLabel}</span>. Your payment stays pending until our team verifies it.
        For cash paid at the hotel, the admin can mark it received.
      </p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor={`payment-reference-${bookingId}`}>Payment transaction ID</label>
        <input
          id={`payment-reference-${bookingId}`}
          value={transactionId}
          onChange={(event) => setTransactionId(event.target.value)}
          maxLength={120}
          required
          placeholder="Payment transaction ID"
          className="min-w-0 flex-1 rounded-lg border border-border bg-white px-3 py-2 text-sm text-warm-900 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? 'Submitting…' : 'Submit for verification'}
        </button>
      </div>
    </form>
  )
}
