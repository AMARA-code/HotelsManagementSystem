'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { createBrowserClient } from '@supabase/ssr'
import {
  BedDouble, Search, LayoutGrid, List,
  RefreshCw, Building2, CheckCircle2,
  Users, Percent, Sparkles, Wrench, Lock
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils/cn'
import { RoomsGrid } from '@/components/rooms/RoomsGrid'
import { RoomDetailModal } from '@/components/rooms/RoomDetailModal'
import { useAdminBranch } from '@/lib/hooks/useAdminBranch'
import PageHeader from '@/components/shared/PageHeader'
import FilterBar from '@/components/shared/FilterBar'
import StatCard from '@/components/shared/StatCard'

const STATUS_FILTERS = [
  { value: 'all',       label: 'All Rooms'  },
  { value: 'available', label: 'Available'  },
  { value: 'occupied',  label: 'Occupied'   },
  { value: 'dirty',     label: 'Dirty'      },
]

export default function RoomsPage() {
  const { selectedBranchId, selectedHotelId, loading: branchLoading } = useAdminBranch()
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  const [rooms,         setRooms]         = useState<any[]>([])
  const [hotels,        setHotels]        = useState<any[]>([])
  const [loading,       setLoading]       = useState(true)
  const [view,          setView]          = useState<'grid' | 'list'>('grid')
  const [search,        setSearch]        = useState('')
  const [statusFilter,  setStatus]        = useState('all')
  const [hotelFilter,   setHotel]         = useState('all')
  const [selectedRoom,  setSelected]      = useState<any | null>(null)
  const [modalOpen,     setModalOpen]     = useState(false)
  const [stats,         setStats]         = useState({
    total: 0, available: 0, occupied: 0,
    cleaning: 0, maintenance: 0, occupancyRate: 0
  })

  const fetchData = useCallback(async () => {
    if (branchLoading || selectedBranchId === null) return
    setLoading(true)
    try {
      let roomsQuery = supabase
        .from('rooms')
        .select(`
          room_id,
          hotel_id,
          room_type_id,
          room_number,
          floor_number,
          status,
          is_connecting,
          notes,
          last_inspected,
          room_types!room_type_id (
            room_type_id,
            type_name,
            type_category,
            base_price,
            max_occupancy,
            area_sqft,
            bed_type,
            bed_count,
            view_type
          ),
          hotels!hotel_id (
            hotel_id,
            hotel_name,
            city,
            star_rating
          )
        `)
        .eq('is_deleted', false)
        .order('hotel_id')
        .order('floor_number')
        .order('room_number')
      if (selectedHotelId !== null) roomsQuery = roomsQuery.eq('hotel_id', selectedHotelId)
      const [roomsRes, hotelsRes] = await Promise.all([
        roomsQuery,
        supabase
          .from('hotels')
          .select('hotel_id, hotel_name, city')
          .eq('is_deleted', false)
          .order('hotel_name'),
      ])

      if (roomsRes.error) throw roomsRes.error
      if (hotelsRes.error) throw hotelsRes.error

      const r = roomsRes.data || []
      setRooms(r)
      setHotels(hotelsRes.data || [])

     const total     = r.length
const available = r.filter(x => x.status === 'available').length
const occupied  = r.filter(x => x.status === 'occupied').length
const dirty     = r.filter(x => x.status === 'dirty').length
setStats({
  total, available, occupied,
  cleaning: dirty, maintenance: 0,
  occupancyRate: total > 0 ? Math.round((occupied / total) * 100) : 0
})
    } catch (err: any) {
      toast.error('Failed to load rooms: ' + err.message)
    } finally {
      setLoading(false)
    }
  }, [branchLoading, selectedBranchId, selectedHotelId])

  useEffect(() => { fetchData() }, [fetchData])

  const filtered = rooms.filter(r => {
    const matchHotel  = hotelFilter === 'all' || String(r.hotel_id) === hotelFilter
    const matchStatus = statusFilter === 'all' || r.status === statusFilter
    const q           = search.toLowerCase()
    const matchSearch = !q
      || r.room_number?.toLowerCase().includes(q)
      || (r.room_types as any)?.type_name?.toLowerCase().includes(q)
      || (r.hotels as any)?.hotel_name?.toLowerCase().includes(q)
    return matchHotel && matchStatus && matchSearch
  })

  const openRoom = (room: any) => { setSelected(room); setModalOpen(true) }

  return (
    <div className="min-h-screen">
      <div className="space-y-4 p-3 sm:p-4 lg:p-6">

        {/* Header */}
        <PageHeader title="Rooms" description="Monitor room status across properties" />

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { label: 'Total Rooms', value: stats.total, icon: BedDouble, accent: 'azure' as const },
            { label: 'Available', value: stats.available, icon: CheckCircle2, accent: 'emerald' as const },
            { label: 'Occupied', value: stats.occupied, icon: Users, accent: 'azure' as const },
            { label: 'Dirty', value: stats.cleaning, icon: Sparkles, accent: 'gold' as const },
            { label: 'Occupancy Rate', value: `${stats.occupancyRate}%`, icon: Percent, accent: 'violet' as const },
          ].map((s, i) => (
            <StatCard
              key={s.label}
              title={s.label}
              value={String(s.value)}
              icon={s.icon}
              iconColor=""
              iconBg=""
              accent={s.accent}
              delay={i * 0.04}
            />
          ))}
        </div>

        {/* Toolbar */}
        <FilterBar>
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search rooms, types…"
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-azure-500/30 focus:border-azure-400 shadow-sm"
            />
          </div>

          <select
            value={hotelFilter}
            onChange={e => setHotel(e.target.value)}
            className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none shadow-sm text-slate-700"
          >
            <option value="all">All Hotels</option>
            {hotels.map((h: any) => (
              <option key={h.hotel_id} value={String(h.hotel_id)}>{h.hotel_name}</option>
            ))}
          </select>

          <div className="flex items-center bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
            {(['grid', 'list'] as const).map(v => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={cn(
                  'px-3 py-2.5 transition-colors',
                  view === v ? 'bg-azure-500 text-white' : 'text-slate-500 hover:bg-slate-50'
                )}
              >
                {v === 'grid' ? <LayoutGrid className="w-4 h-4" /> : <List className="w-4 h-4" />}
              </button>
            ))}
          </div>

          <button
            onClick={fetchData}
            className="p-2.5 bg-white border border-slate-200 rounded-xl shadow-sm hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className={cn('w-4 h-4 text-slate-500', loading && 'animate-spin')} />
          </button>
        </FilterBar>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map(f => {
            const count = f.value === 'all'
              ? rooms.length
              : rooms.filter(r => r.status === f.value).length
            return (
              <button
                key={f.value}
                onClick={() => setStatus(f.value)}
                className={cn(
                  'px-3 py-1.5 rounded-full text-xs font-medium border transition-all flex items-center gap-1.5',
                  statusFilter === f.value
                    ? 'gradient-azure text-white border-transparent shadow-azure'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-azure-300 hover:text-azure-600'
                )}
              >
                {f.label}
                <span className={cn(
                  'px-1.5 py-0.5 rounded-full text-xs font-bold',
                  statusFilter === f.value ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                )}>
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Rooms Content */}
      <div className="px-6 pb-8">
        <RoomsGrid
          rooms={filtered}
          loading={loading}
          view={view}
          onSelectRoom={openRoom}
        />
      </div>

      {/* Detail Modal */}
      <AnimatePresence>
        {modalOpen && selectedRoom && (
          <RoomDetailModal
            room={selectedRoom}
            onClose={() => { setModalOpen(false); setSelected(null) }}
            onRefresh={fetchData}
          />
        )}
      </AnimatePresence>
    </div>
  )
}