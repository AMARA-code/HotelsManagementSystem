'use client'

import { useEffect, useState } from 'react'
import { Tag } from 'lucide-react'
import { toast } from 'sonner'

export default function OnlineDiscountCard() {
  const [percent, setPercent] = useState('')
  const [active, setActive] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch('/api/discounts/online')
      .then(async (response) => {
        const data = await response.json()
        if (!response.ok) throw new Error(data.error ?? 'Could not load the discount')
        if (cancelled) return
        setActive(Boolean(data.active))
        setPercent(data.active ? String(data.percent) : '')
      })
      .catch((error: unknown) => {
        if (!cancelled) toast.error(error instanceof Error ? error.message : 'Could not load the discount')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [])

  async function save(nextActive: boolean) {
    const value = Number(percent)
    setSaving(true)
    try {
      const response = await fetch('/api/discounts/online', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: nextActive, percent: value }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error ?? 'Could not save the discount')
      setActive(Boolean(data.active))
      setPercent(data.active ? String(data.percent) : '')
      toast.success(data.active ? `Online discount is ${data.percent}%` : 'Online discount removed')
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Could not save the discount')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50">
          <Tag className="h-4 w-4 text-emerald-700" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-900">Online payment discount</p>
          <p className="text-xs text-slate-500">
            {loading ? 'Loading the current offer…' : active ? `${percent}% off JazzCash payments on the guest site` : 'No online discount is applied to new payments'}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="number"
          min="0"
          max="100"
          step="0.01"
          value={percent}
          disabled={loading || saving}
          onChange={(event) => setPercent(event.target.value)}
          placeholder="Percent"
          className="h-9 w-24 rounded-lg border border-slate-200 px-3 text-sm"
        />
        <button
          type="button"
          disabled={loading || saving}
          onClick={() => save(true)}
          className="h-9 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white disabled:opacity-60"
        >
          Save
        </button>
        <button
          type="button"
          disabled={loading || saving || !active}
          onClick={() => save(false)}
          className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 disabled:opacity-60"
        >
          Remove
        </button>
      </div>
    </div>
  )
}
