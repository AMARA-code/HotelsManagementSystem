import { createClient } from '@supabase/supabase-js'

export type OnlineDiscount = {
  active: boolean
  percent: number
}

const SETTING_TITLE = 'online_payment_discount'

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  if (!url || !key) throw new Error('Supabase admin credentials are not configured')
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
}

function parseDiscount(message: string | null | undefined): OnlineDiscount {
  if (!message) return { active: false, percent: 0 }
  try {
    const parsed = JSON.parse(message) as { active?: unknown; percent?: unknown }
    const percent = Number(parsed.percent)
    if (!Number.isFinite(percent) || percent <= 0 || parsed.active !== true) {
      return { active: false, percent: 0 }
    }
    return { active: true, percent: Math.min(100, Math.round(percent * 100) / 100) }
  } catch {
    return { active: false, percent: 0 }
  }
}

export function discountAmountFor(total: number, offer: OnlineDiscount) {
  if (!offer.active || offer.percent <= 0 || !Number.isFinite(total) || total <= 0) return 0
  return Math.round(total * offer.percent / 100)
}

export async function getOnlineDiscount(): Promise<OnlineDiscount> {
  const db = adminClient()
  const { data, error } = await db
    .from('notifications')
    .select('message')
    .eq('title', SETTING_TITLE)
    .order('notification_id', { ascending: false })
    .limit(1)
  if (error) throw new Error(error.message)
  return parseDiscount(data?.[0]?.message)
}

export async function saveOnlineDiscount(next: OnlineDiscount) {
  const db = adminClient()
  const stored: OnlineDiscount = next.active && next.percent > 0
    ? { active: true, percent: Math.min(100, Math.round(next.percent * 100) / 100) }
    : { active: false, percent: 0 }
  const message = JSON.stringify(stored)
  const { data: existing, error: lookupError } = await db
    .from('notifications')
    .select('notification_id')
    .eq('title', SETTING_TITLE)
    .order('notification_id', { ascending: false })
    .limit(1)
  if (lookupError) throw new Error(lookupError.message)

  if (existing?.[0]?.notification_id) {
    const { error } = await db
      .from('notifications')
      .update({ message, type: 'system_setting', link: '/bookings', is_read: true })
      .eq('notification_id', existing[0].notification_id)
    if (error) throw new Error(error.message)
  } else {
    const { error } = await db.from('notifications').insert({
      type: 'system_setting',
      title: SETTING_TITLE,
      message,
      link: '/bookings',
      is_read: true,
    })
    if (error) throw new Error(error.message)
  }
  return stored
}
