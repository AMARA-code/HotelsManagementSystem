'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Users, Search, Crown, ArrowRight, MapPin } from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { vipColors } from '@/lib/constants/colors'
import { cn } from '@/lib/utils/cn'
import { useAdminBranch } from '@/lib/hooks/useAdminBranch'
import ErrorState from '@/components/shared/ErrorState'
import PageHeader from '@/components/shared/PageHeader'
import FilterBar from '@/components/shared/FilterBar'
import EmptyState from '@/components/shared/EmptyState'
import LoadingSkeleton from '@/components/shared/LoadingSkeleton'

interface Guest {
  guest_id: number
  first_name: string
  last_name: string
  email: string
  phone: string
  nationality: string | null
  city: string | null
  vip_status: string
  country: string | null
}

export default function GuestsPage() {
  const { selectedBranchId, selectedHotelId, loading: branchLoading } = useAdminBranch()
  const [guests, setGuests] = useState<Guest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (branchLoading || selectedBranchId === null) return
    let active = true
    async function fetchGuests() {
      setLoading(true)
      setError(null)
      const supabase = createClient()
      try {
        let bookingsQuery = supabase
          .from('bookings')
          .select('guest_id')
          .eq('is_deleted', false)
        if (selectedHotelId !== null) bookingsQuery = bookingsQuery.eq('hotel_id', selectedHotelId)
        const { data: bookingRows, error: bookingError } = await bookingsQuery
        if (bookingError) throw bookingError
        const guestIds = [...new Set((bookingRows ?? []).map((booking) => booking.guest_id))]
        if (guestIds.length === 0) {
          if (active) setGuests([])
          return
        }
        const { data, error: guestError } = await supabase
          .from('guests')
          .select('guest_id, first_name, last_name, email, phone, nationality, city, country, vip_status')
          .in('guest_id', guestIds)
          .order('guest_id')
        if (guestError) throw guestError
        if (active) setGuests(data ?? [])
      } catch (fetchError) {
        console.error('Guests page query failed:', fetchError)
        if (active) setError('Guests could not be loaded.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void fetchGuests()
    return () => { active = false }
  }, [branchLoading, selectedBranchId, selectedHotelId])

  const filtered = guests.filter(g => {
    const s = search.toLowerCase()
    return (
      g.first_name.toLowerCase().includes(s) ||
      g.last_name.toLowerCase().includes(s) ||
      g.email.toLowerCase().includes(s) ||
      g.phone.includes(s)
    )
  })

  return (
    <div className="space-y-4 pb-8">
      <PageHeader
        title="Guests"
        description="Guests with reservations at the active branch scope"
        actions={
          <div className="inline-flex items-center gap-2 rounded-lg border border-warm-200 bg-white px-3 py-2 text-sm font-medium text-warm-700">
            <Users className="h-4 w-4 text-primary" />
            {guests.length} guests
          </div>
        }
      />

      {/* Search */}
      <FilterBar>
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-warm-400" />
          <input
            type="text"
            placeholder="Search by name, email or phone..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full rounded-lg border border-warm-200 bg-white py-2 pl-9 pr-3 text-sm text-warm-800 placeholder:text-warm-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
          />
        </div>
      </FilterBar>

      {error && <ErrorState message={error} />}

      {/* VIP Filter Tabs */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15 }}
        className="flex items-center gap-2 flex-wrap"
      >
        {['all', 'diamond', 'platinum', 'gold', 'silver', 'none'].map(tier => (
          <button
            key={tier}
            className="px-4 py-2 rounded-xl text-sm font-semibold border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-all capitalize"
          >
            {tier === 'all' ? 'All Tiers' : tier}
          </button>
        ))}
      </motion.div>

      {/* Guest Grid */}
      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-warm-200 bg-white">
          <EmptyState title="No guests found" description="Try a different search or branch." icon={Users} />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((guest, idx) => {
            const vip = vipColors[guest.vip_status as keyof typeof vipColors] ?? vipColors.none
            return (
              <motion.div
                key={guest.guest_id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03 }}
                whileHover={{ y: -2 }}
                className="bg-white rounded-2xl border border-slate-100 shadow-card hover:shadow-card-hover transition-all duration-200 p-5"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="font-bold text-slate-900">
                      {guest.first_name} {guest.last_name}
                    </p>
                    {guest.vip_status !== 'none' && (
                      <span className={cn(
                        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border mt-0.5',
                        vip.bg, vip.text, vip.border
                      )}>
                        <Crown className="w-2.5 h-2.5" />
                        {guest.vip_status}
                      </span>
                    )}
                  </div>
                  <Link
                    href={`/guests/${guest.guest_id}`}
                    className="w-8 h-8 rounded-lg bg-azure-50 flex items-center justify-center text-azure-600 hover:bg-azure-100 transition-colors"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs text-slate-500 truncate">{guest.email}</p>
                  <p className="text-xs text-slate-500">{guest.phone}</p>
                  {(guest.city || guest.nationality) && (
                    <div className="flex items-center gap-1 text-xs text-slate-400">
                      <MapPin className="w-3 h-3" />
                      {guest.city ? `${guest.city}, ` : ''}{guest.nationality}
                    </div>
                  )}
                </div>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}