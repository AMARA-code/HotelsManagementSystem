'use client'

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'

export type AdminBranch = {
  hotel_id: number
  hotel_name: string
  city: string | null
  label: string
}

export type BranchId = number | 'all'

export type AdminBranchContextValue = {
  hotels: AdminBranch[]
  selectedBranchId: BranchId | null
  selectedHotelId: number | null
  selectedBranchName: string
  loading: boolean
  error: string | null
  setSelectedBranch: (branchId: BranchId) => void
}

export const AdminBranchContext = createContext<AdminBranchContextValue | null>(null)

const BRANCH_COOKIE = 'grand-azure-admin-branch'

function branchLabel(hotel: Pick<AdminBranch, 'hotel_name' | 'city'>) {
  const city = hotel.city?.trim()
  if (city) return city
  return hotel.hotel_name.replace(/^(Grand Azure|Azure Boutique)\s+/i, '').trim()
}

function cookieBranchId() {
  if (typeof document === 'undefined') return null
  const entry = document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith(`${BRANCH_COOKIE}=`))
  return entry?.split('=')[1] ?? null
}

function writeBranchCookie(branchId: BranchId) {
  const secure = window.location.protocol === 'https:' ? '; secure' : ''
  document.cookie = `${BRANCH_COOKIE}=${branchId}; path=/; max-age=31536000; samesite=lax${secure}`
}

export default function AdminBranchProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [hotels, setHotels] = useState<AdminBranch[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const queryString = searchParams.toString()
  const branchParam = searchParams.get('branch')
  const selectedBranchId = useMemo<BranchId | null>(() => {
    if (hotels.length === 0) return null
    if (branchParam === 'all') return 'all'

    const urlBranch = branchParam ? Number(branchParam) : NaN
    if (Number.isInteger(urlBranch) && hotels.some((hotel) => hotel.hotel_id === urlBranch)) {
      return urlBranch
    }

    const cookieId = cookieBranchId()
    if (cookieId === 'all') return 'all'
    const savedBranch = Number(cookieId)
    if (Number.isInteger(savedBranch) && hotels.some((hotel) => hotel.hotel_id === savedBranch)) {
      return savedBranch
    }

    return hotels.find((hotel) =>
      `${hotel.city ?? ''} ${hotel.hotel_name}`.toLowerCase().includes('islamabad')
    )?.hotel_id ?? hotels[0].hotel_id
  }, [branchParam, hotels])

  useEffect(() => {
    let active = true

    async function fetchHotels() {
      try {
        const supabase = createClient()
        const { data, error: queryError } = await supabase
          .from('hotels')
          .select('hotel_id, hotel_name, city')
          .order('hotel_name')

        if (queryError) throw queryError
        if (!data?.length) throw new Error('No hotel branches are configured.')
        if (!active) return

        setHotels(data.map((hotel) => ({ ...hotel, label: branchLabel(hotel) })))
        setError(null)
      } catch (fetchError) {
        console.error('Admin branch list error:', fetchError)
        if (!active) return
        const message = 'Failed to load hotel branches.'
        setError(message)
        toast.error(message)
      } finally {
        if (active) setLoading(false)
      }
    }

    void fetchHotels()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (loading || error || hotels.length === 0) return
    if (selectedBranchId === null) return
    writeBranchCookie(selectedBranchId)
    if (branchParam === String(selectedBranchId)) return
    const params = new URLSearchParams(queryString)
    params.set('branch', String(selectedBranchId))
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }, [branchParam, error, hotels.length, loading, pathname, queryString, router, selectedBranchId])

  const setSelectedBranch = useCallback((branchId: BranchId) => {
    if (branchId !== 'all' && !hotels.some((hotel) => hotel.hotel_id === branchId)) {
      const message = 'That hotel branch is not available.'
      console.error(message, { branchId })
      toast.error(message)
      return
    }

    writeBranchCookie(branchId)
    const params = new URLSearchParams(queryString)
    params.set('branch', String(branchId))
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }, [hotels, pathname, queryString, router])

  const selectedBranchName = selectedBranchId === 'all'
    ? 'All branches'
    : hotels.find((hotel) => hotel.hotel_id === selectedBranchId)?.label ?? 'Loading branches'

  const value = useMemo<AdminBranchContextValue>(() => ({
    hotels,
    selectedBranchId,
    selectedHotelId: typeof selectedBranchId === 'number' ? selectedBranchId : null,
    selectedBranchName,
    loading,
    error,
    setSelectedBranch,
  }), [error, hotels, loading, selectedBranchId, selectedBranchName, setSelectedBranch])

  return <AdminBranchContext.Provider value={value}>{children}</AdminBranchContext.Provider>
}
