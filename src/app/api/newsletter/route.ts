import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: Request) {
  try {
    const { email } = await req.json()
    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return NextResponse.json({ error: 'A valid email is required.' }, { status: 400 })
    }

    const supabase = await createClient()
    const { error } = await supabase.from('newsletter_subscribers').insert({
      email: email.trim().toLowerCase(),
    })

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ ok: true, already: true })
      }
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Could not subscribe.' }, { status: 500 })
  }
}
