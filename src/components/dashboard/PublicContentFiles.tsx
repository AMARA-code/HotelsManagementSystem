'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Download, FileText, UploadCloud } from 'lucide-react'
import { toast } from 'sonner'
import { branches } from '@/lib/constants/branches'
import type { BranchSlug } from '@/lib/constants/hotelBranch'
import type { VenueMenu } from '@/lib/guest-forms/store'

type MenuKind = 'dining' | 'wellness'
type MenuResponse = { menus?: VenueMenu[]; error?: string }
type UploadResponse = { menu?: VenueMenu; error?: string }

export default function PublicContentFiles() {
  const [hotelSlug, setHotelSlug] = useState<BranchSlug>(branches[0].slug)
  const [kind, setKind] = useState<MenuKind>('dining')
  const [venueId, setVenueId] = useState('')
  const [menus, setMenus] = useState<VenueMenu[]>([])
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const branch = branches.find((item) => item.slug === hotelSlug) ?? branches[0]
  const venueOptions = useMemo(
    () =>
      kind === 'dining'
        ? branch.dining.venues.map((venue) => ({ id: venue.id, name: venue.name }))
        : [{
            id: `${branch.slug}-wellness-treatment-menu`,
            name: `${branch.wellness.spaName} Treatment Menu`,
          }],
    [branch, kind]
  )
  const selectedVenueId = venueOptions.some((venue) => venue.id === venueId)
    ? venueId
    : venueOptions[0]?.id ?? ''
  const visibleMenus = menus.filter(
    (menu) => menu.hotelSlug === hotelSlug && (menu.kind ?? 'dining') === kind
  )

  useEffect(() => {
    let active = true
    async function loadMenus() {
      try {
        const response = await fetch('/api/menus', { cache: 'no-store' })
        const result = (await response.json()) as MenuResponse
        if (!response.ok) throw new Error(result.error || 'Could not load uploaded files.')
        if (active) setMenus(result.menus ?? [])
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Could not load uploaded files.')
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadMenus()
    return () => {
      active = false
    }
  }, [])

  async function uploadFile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!file || !selectedVenueId) {
      setError('Choose a file and section before uploading.')
      return
    }

    setUploading(true)
    setError('')
    const formData = new FormData()
    formData.set('file', file)
    formData.set('venueId', selectedVenueId)
    formData.set('hotelSlug', hotelSlug)
    formData.set('kind', kind)

    try {
      const response = await fetch('/api/menus', { method: 'POST', body: formData })
      const result = (await response.json()) as UploadResponse
      if (!response.ok) {
        throw new Error(result.error || 'The file could not be uploaded.')
      }
      const uploadedMenu = result.menu
      if (!uploadedMenu) throw new Error('The server did not return the uploaded file.')
      setMenus((current) => [
        ...current.filter(
          (menu) =>
            menu.venueId !== uploadedMenu.venueId ||
            menu.hotelSlug !== uploadedMenu.hotelSlug ||
            (menu.kind ?? 'dining') !== (uploadedMenu.kind ?? 'dining')
        ),
        uploadedMenu,
      ])
      setFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      toast.success('File uploaded and published to the hotel website.')
    } catch (uploadError) {
      const message = uploadError instanceof Error ? uploadError.message : 'The file could not be uploaded.'
      setError(message)
      toast.error(message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-azure-50 text-azure-700">
          <FileText className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Website Menus &amp; Documents</h2>
          <p className="mt-1 text-sm text-slate-500">
            Upload dining menus and spa treatment menus to publish them on the guest website.
          </p>
        </div>
      </div>

      <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[1.1fr_0.9fr]">
        <form onSubmit={uploadFile} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Hotel</span>
              <select
                value={hotelSlug}
                onChange={(event) => setHotelSlug(event.target.value as BranchSlug)}
                className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-azure-500 focus:ring-2 focus:ring-azure-100"
              >
                {branches.map((item) => (
                  <option key={item.slug} value={item.slug}>{item.name}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Document type</span>
              <select
                value={kind}
                onChange={(event) => setKind(event.target.value as MenuKind)}
                className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-azure-500 focus:ring-2 focus:ring-azure-100"
              >
                <option value="dining">Dining menu</option>
                <option value="wellness">Wellness treatment menu</option>
              </select>
            </label>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">
              {kind === 'dining' ? 'Restaurant or lounge' : 'Treatment menu'}
            </span>
            <select
              value={selectedVenueId}
              onChange={(event) => setVenueId(event.target.value)}
              className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-azure-500 focus:ring-2 focus:ring-azure-100"
            >
              {venueOptions.map((venue) => (
                <option key={venue.id} value={venue.id}>{venue.name}</option>
              ))}
            </select>
          </label>

          <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center hover:border-azure-400 hover:bg-azure-50/40">
            <UploadCloud className="mb-2 h-5 w-5 text-azure-700" />
            <span className="text-sm font-medium text-slate-800">
              {file ? file.name : 'Choose a menu file'}
            </span>
            <span className="mt-1 text-xs text-slate-500">
              {kind === 'dining' ? 'PDF or DOCX · up to 10 MB' : 'PDF, DOC or DOCX · up to 15 MB'}
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept={kind === 'dining'
                ? '.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document'
                : '.pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document'}
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              className="sr-only"
            />
          </label>

          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

          <button type="submit" disabled={uploading || loading} className="btn-primary disabled:cursor-not-allowed disabled:opacity-60">
            {uploading ? 'Uploading…' : 'Upload and Publish'}
          </button>
        </form>

        <div className="rounded-xl bg-slate-50 p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-slate-800">
            Published {kind === 'dining' ? 'dining menus' : 'treatment menus'}
          </h3>
          {loading ? (
            <p className="mt-4 text-sm text-slate-500">Loading uploaded files…</p>
          ) : visibleMenus.length ? (
            <ul className="mt-3 divide-y divide-slate-200">
              {visibleMenus.map((menu) => (
                <li key={`${menu.hotelSlug}-${menu.venueId}`} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">{menu.venueName}</p>
                    <p className="truncate text-xs text-slate-500">{menu.fileName}</p>
                  </div>
                  <a
                    href={menu.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${menu.fileName}`}
                    className="shrink-0 rounded-lg p-2 text-azure-700 hover:bg-azure-100"
                  >
                    <Download className="h-4 w-4" />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-slate-500">
              No files have been published for this hotel and document type.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
