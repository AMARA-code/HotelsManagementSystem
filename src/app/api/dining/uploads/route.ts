import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { NextResponse } from 'next/server'
import {
  createDiningServiceClient,
  parseHotelId,
  requireDiningStaff,
  validDiningHotel,
} from '@/lib/dining/server'

const IMAGE_LIMIT = 5 * 1024 * 1024
const MENU_LIMIT = 10 * 1024 * 1024
const MIME_BY_EXTENSION: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
}

function signatureMatches(extension: string, bytes: Buffer) {
  if (extension === '.jpg' || extension === '.jpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  }
  if (extension === '.png') {
    return bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  }
  if (extension === '.webp') {
    return bytes.length >= 12 &&
      bytes.toString('ascii', 0, 4) === 'RIFF' &&
      bytes.toString('ascii', 8, 12) === 'WEBP'
  }
  if (extension === '.pdf') return bytes.toString('ascii', 0, 5) === '%PDF-'
  if (extension === '.docx') {
    return bytes.length >= 4 &&
      bytes[0] === 0x50 && bytes[1] === 0x4b &&
      bytes[2] === 0x03 && bytes[3] === 0x04
  }
  return false
}

export async function POST(request: Request) {
  if (!(await requireDiningStaff())) {
    return NextResponse.json({ error: 'An active admin or staff session is required to upload files.' }, { status: 401 })
  }

  try {
    const form = await request.formData()
    const hotelId = parseHotelId(form.get('hotelId'))
    const kind = form.get('kind')
    const file = form.get('file')
    if (!hotelId || (kind !== 'image' && kind !== 'menu') || !(file instanceof File)) {
      return NextResponse.json({ error: 'Choose a hotel, file type and file.' }, { status: 400 })
    }

    await validDiningHotel(hotelId)
    const extension = path.extname(file.name).toLowerCase()
    const isImage = kind === 'image'
    const allowed = isImage
      ? ['.jpg', '.jpeg', '.png', '.webp']
      : ['.pdf', '.docx']
    if (!allowed.includes(extension) || MIME_BY_EXTENSION[extension] !== file.type.toLowerCase()) {
      return NextResponse.json({
        error: isImage
          ? 'Restaurant photos must be JPG, PNG or WebP images with a matching file type.'
          : 'Menus must be PDF or DOCX files with a matching file type.',
      }, { status: 415 })
    }

    const maxSize = isImage ? IMAGE_LIMIT : MENU_LIMIT
    if (file.size < 1 || file.size > maxSize) {
      return NextResponse.json({
        error: isImage ? 'Restaurant photos must be no larger than 5 MB.' : 'Menu documents must be no larger than 10 MB.',
      }, { status: 413 })
    }

    const bytes = Buffer.from(await file.arrayBuffer())
    if (!signatureMatches(extension, bytes)) {
      return NextResponse.json({ error: 'The file contents do not match the selected file type.' }, { status: 415 })
    }

    const objectPath = `${hotelId}/${kind}/${randomUUID()}${extension}`
    const db = createDiningServiceClient()
    const { error: uploadError } = await db.storage
      .from('dining-assets')
      .upload(objectPath, bytes, { contentType: file.type, upsert: false })
    if (uploadError) throw new Error(uploadError.message)
    const { data } = db.storage.from('dining-assets').getPublicUrl(objectPath)
    return NextResponse.json({
      file: {
        url: data.publicUrl,
        fileName: path.basename(file.name).replace(/[^\w.-]/g, '_').slice(-120),
      },
    })
  } catch (error) {
    console.error('[dining/uploads]', error)
    return NextResponse.json({ error: error instanceof Error ? error.message : 'The file could not be uploaded.' }, { status: 500 })
  }
}
