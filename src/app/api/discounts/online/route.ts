import { NextResponse } from 'next/server'
import { getOnlineDiscount, saveOnlineDiscount } from '@/lib/bookings/onlineDiscount'
import { getViewerContext } from '@/lib/supabase/guest-portal'

export async function GET() {
  try {
    const discount = await getOnlineDiscount()
    return NextResponse.json(discount)
  } catch (error) {
    console.error('[discounts/online] read failed:', error)
    return NextResponse.json({ error: 'The online discount could not be loaded' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  const viewer = await getViewerContext()
  if (!viewer.isStaff) {
    return NextResponse.json({ error: 'Only staff can change the online discount' }, { status: 403 })
  }

  const body: unknown = await request.json().catch(() => null)
  const percent = body && typeof body === 'object' && 'percent' in body ? Number(body.percent) : NaN
  const active = body && typeof body === 'object' && 'active' in body ? body.active === true : false
  if (active && (!Number.isFinite(percent) || percent <= 0 || percent > 100)) {
    return NextResponse.json({ error: 'Enter a discount between 0.01 and 100 percent' }, { status: 400 })
  }

  try {
    const discount = await saveOnlineDiscount({ active, percent: active ? percent : 0 })
    return NextResponse.json(discount)
  } catch (error) {
    console.error('[discounts/online] save failed:', error)
    return NextResponse.json({ error: 'The online discount could not be saved' }, { status: 500 })
  }
}
