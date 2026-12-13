import { NextResponse } from 'next/server'
import { mkdir, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import path from 'path'
import { branches } from '@/lib/constants/branches'
import { getViewerContext } from '@/lib/supabase/guest-portal'
import { getVenueMenus, upsertMenu } from '@/lib/guest-forms/store'

export async function GET() {
  return NextResponse.json({ menus: await getVenueMenus() })
}

export async function POST(req: Request) {
  const viewer = await getViewerContext()
  if (!viewer.isStaff) {
    return NextResponse.json({ error: 'Staff access is required to upload menu files.' }, { status: 403 })
  }

  const form = await req.formData()
  const file = form.get('file')
  const venueId = String(form.get('venueId') ?? '')
  const hotelSlug = String(form.get('hotelSlug') ?? '')
  const kind = form.get('kind')
  const branch = branches.find((item) => item.slug === hotelSlug)

  if (!branch || !venueId || !(file instanceof File) || (kind !== 'dining' && kind !== 'wellness')) {
    return NextResponse.json({ error: 'Choose a hotel, section, venue and file.' }, { status: 400 })
  }

  const venueName =
    kind === 'wellness'
      ? `${branch.wellness.spaName} Treatment Menu`
      : branch.dining.venues.find((venue) => venue.id === venueId)?.name
  const expectedWellnessId = `${branch.slug}-wellness-treatment-menu`
  if (!venueName || (kind === 'wellness' && venueId !== expectedWellnessId)) {
    return NextResponse.json({ error: 'The selected venue is not valid for this hotel.' }, { status: 400 })
  }

  const ext = path.extname(file.name).toLowerCase()
  const allowedExtensions = kind === 'dining' ? ['.pdf', '.docx'] : ['.pdf', '.doc', '.docx']
  const expectedMime = ext === '.pdf'
    ? 'application/pdf'
    : ext === '.docx'
      ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      : 'application/msword'
  if (!allowedExtensions.includes(ext) || file.type.toLowerCase() !== expectedMime) {
    return NextResponse.json({
      error: kind === 'dining'
        ? 'Dining menus must be PDF or DOCX files with a matching file type.'
        : 'Upload a PDF, DOC or DOCX file with a matching file type.',
    }, { status: 415 })
  }
  const maxSize = kind === 'dining' ? 10 * 1024 * 1024 : 15 * 1024 * 1024
  if (file.size === 0 || file.size > maxSize) {
    return NextResponse.json({
      error: kind === 'dining' ? 'Dining menus must be no larger than 10 MB.' : 'Files must be between 1 byte and 15 MB.',
    }, { status: 413 })
  }

  const safeVenueId = venueId.replace(/[^a-zA-Z0-9_-]/g, '-')
  const safe = `${safeVenueId}-${randomUUID()}${ext}`
  const dir = path.join(process.cwd(), 'public', 'menus')
  await mkdir(dir, { recursive: true })
  const bytes = Buffer.from(await file.arrayBuffer())
  if (
    (ext === '.pdf' && bytes.toString('ascii', 0, 5) !== '%PDF-') ||
    (ext === '.docx' && !(bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04))
  ) {
    return NextResponse.json({ error: 'The file contents do not match the selected document type.' }, { status: 415 })
  }
  await writeFile(path.join(dir, safe), bytes)
  const url = `/menus/${safe}`
  const menu = await upsertMenu({
    venueId,
    venueName,
    hotelSlug,
    kind,
    fileName: path.basename(file.name),
    url,
    uploadedAt: new Date().toISOString(),
  })
  return NextResponse.json({ ok: true, menu })
}
