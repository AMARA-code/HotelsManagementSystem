import { NextResponse } from 'next/server'
import { mkdir, writeFile } from 'fs/promises'
import path from 'path'
import { getGuestForms, upsertMenu } from '@/lib/guest-forms/store'

export async function GET() {
  const store = await getGuestForms()
  return NextResponse.json({ menus: store.menus })
}

export async function POST(req: Request) {
  const form = await req.formData()
  const file = form.get('file')
  const venueId = String(form.get('venueId') ?? '')
  const venueName = String(form.get('venueName') ?? '')
  const hotelSlug = String(form.get('hotelSlug') ?? '')
  if (!venueId || !(file instanceof File)) {
    return NextResponse.json({ error: 'File and venue are required.' }, { status: 400 })
  }

  const ext = path.extname(file.name) || '.pdf'
  const safe = `${venueId}-${Date.now()}${ext}`
  const dir = path.join(process.cwd(), 'public', 'menus')
  await mkdir(dir, { recursive: true })
  const bytes = Buffer.from(await file.arrayBuffer())
  await writeFile(path.join(dir, safe), bytes)
  const url = `/menus/${safe}`
  const menu = await upsertMenu({
    venueId,
    venueName,
    hotelSlug,
    fileName: file.name,
    url,
    uploadedAt: new Date().toISOString(),
  })
  return NextResponse.json({ ok: true, menu })
}
