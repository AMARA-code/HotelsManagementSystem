'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  Bell,
  Building2,
  CheckCheck,
  ChevronDown,
  LogOut,
  Menu,
  PanelLeft,
  Search,
  UserRound,
  X,
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { useAdminBranch } from '@/lib/hooks/useAdminBranch'
import BrandMark from '@/components/guest-portal/BrandMark'

type TopbarProps = {
  onMenuClick: () => void
  onSidebarToggle: () => void
  sidebarCollapsed: boolean
}

type CurrentUser = {
  firstName: string
  fullName: string
  email: string
  roleName: string
  initials: string
}

type Notification = {
  notification_id: number
  type: string
  title: string
  message: string
  link: string
  is_read: boolean
  created_at: string
}

type LiveStats = {
  arrivals: number
  occupancy: number
  maintenance: number
}

function initials(firstName: string, lastName: string) {
  return `${firstName.trim().charAt(0)}${lastName.trim().charAt(0)}`.toUpperCase() || 'GA'
}

function NotificationList({
  notifications,
  error,
  onDismiss,
  onDismissAll,
  onNavigate,
}: {
  notifications: Notification[]
  error: string | null
  onDismiss: (id: number) => void
  onDismissAll: () => void
  onNavigate: (link: string) => void
}) {
  if (error) {
    return <p role="alert" className="p-4 text-xs text-rose-700">{error}</p>
  }

  if (notifications.length === 0) {
    return (
      <div className="px-4 py-8 text-center">
        <p className="text-sm font-medium text-warm-700">You’re all caught up</p>
        <p className="mt-1 text-xs text-warm-500">No new notifications.</p>
      </div>
    )
  }

  return (
    <>
      <div className="flex items-center justify-between border-b border-warm-200 px-3 py-2">
        <div>
          <p className="text-xs font-semibold text-warm-900">Notifications</p>
          <p className="text-[11px] text-warm-500">{notifications.length} unread</p>
        </div>
        <button
          type="button"
          onClick={onDismissAll}
          className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-warm-600 hover:bg-warm-100"
        >
          <CheckCheck className="h-3.5 w-3.5" />
          Mark all read
        </button>
      </div>
      <ul className="max-h-80 divide-y divide-warm-100 overflow-y-auto">
        {notifications.map((notification) => (
          <li key={notification.notification_id} className="flex items-start gap-2.5 px-3 py-2.5">
            <button
              type="button"
              onClick={() => onNavigate(notification.link)}
              className="min-w-0 flex-1 text-left"
            >
              <span className="block truncate text-xs font-semibold text-warm-900">
                {notification.title}
              </span>
              <span className="mt-0.5 block text-[11px] leading-4 text-warm-600">
                {notification.message}
              </span>
              <span className="mt-1 block text-[10px] text-warm-500">
                {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onDismiss(notification.notification_id)}
              aria-label={`Dismiss ${notification.title}`}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-warm-500 hover:bg-warm-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

export default function Topbar({ onMenuClick, onSidebarToggle, sidebarCollapsed }: TopbarProps) {
  const router = useRouter()
  const {
    hotels,
    selectedBranchId,
    selectedBranchName,
    setSelectedBranch,
    loading: branchesLoading,
    error: branchError,
  } = useAdminBranch()
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)
  const [liveStats, setLiveStats] = useState<LiveStats | null>(null)
  const [liveStatsError, setLiveStatsError] = useState(false)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [notificationError, setNotificationError] = useState<string | null>(null)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [search, setSearch] = useState('')
  const notificationRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let active = true

    async function fetchCurrentUser() {
      try {
        const supabase = createClient()
        const { data: { user }, error: authError } = await supabase.auth.getUser()
        if (authError) throw authError
        if (!user?.email) return

        const { data, error } = await supabase
          .from('staff')
          .select('first_name, last_name, email, staff_roles(role_name)')
          .eq('email', user.email)
          .eq('is_deleted', false)
          .eq('is_active', true)
          .maybeSingle()

        if (error) throw error
        if (!active) return

        const firstName = data?.first_name ?? String(user.user_metadata?.first_name ?? 'Staff')
        const lastName = data?.last_name ?? String(user.user_metadata?.last_name ?? '')
        const fullName = [firstName, lastName].filter(Boolean).join(' ')
        const role = Array.isArray(data?.staff_roles) ? data.staff_roles[0] : data?.staff_roles
        setCurrentUser({
          firstName,
          fullName: fullName || user.email,
          email: data?.email ?? user.email,
          roleName: role?.role_name ?? 'Staff',
          initials: initials(firstName, lastName),
        })
      } catch (error) {
        console.error('Admin profile load error:', error)
        if (active) toast.error('Unable to load your profile details.')
      }
    }

    void fetchCurrentUser()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (selectedBranchId === null) return
    let active = true

    async function fetchLiveStats() {
      try {
        const supabase = createClient()
        const today = new Date().toISOString().slice(0, 10)
        let arrivalsQuery = supabase
          .from('bookings')
          .select('booking_id', { count: 'exact', head: true })
          .eq('check_in_date', today)
          .eq('booking_status', 'confirmed')
          .eq('is_deleted', false)
        let occupiedQuery = supabase
          .from('rooms')
          .select('room_id', { count: 'exact', head: true })
          .eq('status', 'occupied')
          .eq('is_deleted', false)
        let roomsQuery = supabase
          .from('rooms')
          .select('room_id', { count: 'exact', head: true })
          .eq('is_deleted', false)
        let maintenanceQuery = supabase
          .from('maintenance_requests')
          .select('request_id', { count: 'exact', head: true })
          .in('status', ['open', 'in_progress'])

        if (typeof selectedBranchId === 'number') {
          arrivalsQuery = arrivalsQuery.eq('hotel_id', selectedBranchId)
          occupiedQuery = occupiedQuery.eq('hotel_id', selectedBranchId)
          roomsQuery = roomsQuery.eq('hotel_id', selectedBranchId)
          maintenanceQuery = maintenanceQuery.eq('hotel_id', selectedBranchId)
        }

        const [arrivals, occupied, rooms, maintenance] = await Promise.all([
          arrivalsQuery,
          occupiedQuery,
          roomsQuery,
          maintenanceQuery,
        ])
        const failed = [arrivals.error, occupied.error, rooms.error, maintenance.error].find(Boolean)
        if (failed) throw failed
        if (!active) return

        const totalRooms = rooms.count ?? 0
        setLiveStats({
          arrivals: arrivals.count ?? 0,
          occupancy: totalRooms > 0 ? Math.round(((occupied.count ?? 0) / totalRooms) * 100) : 0,
          maintenance: maintenance.count ?? 0,
        })
        setLiveStatsError(false)
      } catch (error) {
        console.error('Admin live metrics error:', error)
        if (active) {
          setLiveStats(null)
          setLiveStatsError(true)
        }
      }
    }

    void fetchLiveStats()
    const intervalId = window.setInterval(() => void fetchLiveStats(), 60_000)
    return () => {
      active = false
      window.clearInterval(intervalId)
    }
  }, [selectedBranchId])

  useEffect(() => {
    let active = true
    const supabase = createClient()

    async function fetchNotifications() {
      const { data, error } = await supabase
        .from('notifications')
        .select('notification_id, type, title, message, link, is_read, created_at')
        .eq('is_read', false)
        .order('created_at', { ascending: false })
        .limit(15)

      if (error) {
        console.error('Admin notifications error:', error)
        if (active) setNotificationError('Notifications could not be loaded.')
        return
      }

      if (!active) return
      setNotificationError(null)
      setNotifications((data ?? []) as Notification[])
    }

    void fetchNotifications()
    const intervalId = window.setInterval(() => void fetchNotifications(), 30_000)
    const channel = supabase
      .channel('admin-notifications')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, (payload) => {
        setNotifications((previous) => [payload.new as Notification, ...previous].slice(0, 15))
      })
      .subscribe((status) => {
        if (!active) return
        if (status === 'SUBSCRIBED') {
          setNotificationError(null)
          return
        }
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          // Realtime is optional. The polling refresh above keeps notifications
          // current if the WebSocket cannot connect.
        }
      })

    return () => {
      active = false
      window.clearInterval(intervalId)
      void supabase.removeChannel(channel)
    }
  }, [])

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node
      if (!notificationRef.current?.contains(target)) setNotificationsOpen(false)
      if (!profileRef.current?.contains(target)) setProfileOpen(false)
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  async function dismissNotification(id: number) {
    const supabase = createClient()
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('notification_id', id)
    if (error) {
      console.error('Dismiss notification error:', error)
      toast.error('Unable to dismiss the notification.')
      return
    }
    setNotifications((previous) => previous.filter((notification) => notification.notification_id !== id))
  }

  async function dismissAllNotifications() {
    const ids = notifications.map((notification) => notification.notification_id)
    if (ids.length === 0) return
    const supabase = createClient()
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .in('notification_id', ids)
    if (error) {
      console.error('Dismiss all notifications error:', error)
      toast.error('Unable to mark notifications as read.')
      return
    }
    setNotifications([])
  }

  async function signOut() {
    const supabase = createClient()
    const { error } = await supabase.auth.signOut()
    if (error) {
      console.error('Admin sign out error:', error)
      toast.error('Unable to sign out. Please try again.')
      return
    }
    toast.success('Signed out successfully')
    router.push('/login')
    router.refresh()
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const term = search.trim()
    if (!term) return
    const params = new URLSearchParams({ search: term })
    if (selectedBranchId !== null) params.set('branch', String(selectedBranchId))
    router.push(`/bookings?${params.toString()}`)
    setSearch('')
  }

  return (
    <>
      <div className="h-14 shrink-0" aria-hidden="true" />
      <header className="fixed inset-x-0 top-0 z-50 h-14 border-b border-warm-200 bg-white/95 backdrop-blur">
        <div className="flex h-full items-center gap-2 px-3 sm:px-4">
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Open navigation"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-warm-700 hover:bg-warm-100 md:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onSidebarToggle}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-md text-warm-700 hover:bg-warm-100 xl:flex"
          >
            <PanelLeft className="h-4 w-4" />
          </button>
          <div className="flex min-w-0 shrink-0 items-center gap-2">
            <BrandMark compact className="h-7 w-7 sm:hidden" />
            <span className="text-sm font-semibold text-warm-900">Grand Azure</span>
            <span className="hidden text-[11px] text-warm-500 lg:inline">Hotel operations</span>
          </div>

          <form onSubmit={submitSearch} role="search" className="ml-1 hidden min-w-0 flex-1 xl:flex xl:max-w-[360px]">
            <label htmlFor="admin-global-search" className="sr-only">Search bookings</label>
            <div className="flex h-8 w-full items-center gap-2 rounded-lg border border-warm-200 bg-warm-50 px-2.5 focus-within:border-primary focus-within:bg-white">
              <Search className="h-3.5 w-3.5 shrink-0 text-warm-500" />
              <input
                id="admin-global-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search bookings or guests"
                className="min-w-0 flex-1 bg-transparent text-xs text-warm-900 outline-none placeholder:text-warm-500"
              />
              <kbd className="hidden rounded border border-warm-200 bg-white px-1 text-[9px] text-warm-500 lg:inline">Enter</kbd>
            </div>
          </form>

          <div className="hidden min-w-0 flex-1 items-center justify-center gap-1.5 xl:flex">
            {liveStatsError ? (
              <span role="status" className="rounded-full bg-rose-50 px-2 py-1 text-[10px] font-medium text-rose-700">
                Live metrics unavailable
              </span>
            ) : (
              <>
                <span className="rounded-full border border-warm-200 bg-white px-2 py-1 text-[10px] text-warm-600">
                  Arrivals <strong className="ml-1 font-semibold tabular-nums text-warm-900">{liveStats?.arrivals ?? '—'}</strong>
                </span>
                <span className="rounded-full border border-warm-200 bg-white px-2 py-1 text-[10px] text-warm-600">
                  Occupancy <strong className="ml-1 font-semibold tabular-nums text-warm-900">{liveStats ? `${liveStats.occupancy}%` : '—'}</strong>
                </span>
                <span className="rounded-full border border-warm-200 bg-white px-2 py-1 text-[10px] text-warm-600">
                  Maintenance <strong className="ml-1 font-semibold tabular-nums text-warm-900">{liveStats?.maintenance ?? '—'}</strong>
                </span>
              </>
            )}
          </div>

          <label className="ml-auto flex h-8 max-w-[190px] min-w-[112px] items-center gap-1.5 rounded-lg border border-warm-200 bg-white px-2 sm:max-w-[220px]">
            <Building2 className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span className="sr-only">Select branch</span>
            <select
              aria-label="Select branch"
              value={selectedBranchId === null ? '' : String(selectedBranchId)}
              onChange={(event) => {
                const value = event.target.value
                setSelectedBranch(value === 'all' ? 'all' : Number(value))
              }}
              disabled={branchesLoading || Boolean(branchError)}
              className="min-w-0 flex-1 bg-transparent text-[11px] font-medium text-warm-800 outline-none disabled:text-warm-500"
            >
              <option value="" disabled>
                {branchesLoading ? 'Loading branches…' : branchError ? 'Branches unavailable' : selectedBranchName}
              </option>
              <option value="all">All branches</option>
              {hotels.map((hotel) => (
                <option key={hotel.hotel_id} value={hotel.hotel_id}>{hotel.label}</option>
              ))}
            </select>
            <ChevronDown className="h-3 w-3 shrink-0 text-warm-500" />
          </label>

          <div ref={notificationRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setNotificationsOpen((open) => !open)
                setProfileOpen(false)
              }}
              aria-label={`Notifications${notifications.length ? `, ${notifications.length} unread` : ''}`}
              aria-expanded={notificationsOpen}
              className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-warm-200 bg-white text-warm-700 hover:bg-warm-50"
            >
              <Bell className="h-3.5 w-3.5" />
              {notifications.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-semibold text-white">
                  {notifications.length > 9 ? '9+' : notifications.length}
                </span>
              )}
            </button>
            {notificationsOpen && (
              <div className="absolute right-0 top-10 z-50 w-[min(340px,calc(100vw-24px))] overflow-hidden rounded-xl border border-warm-200 bg-white shadow-lg">
                <NotificationList
                  notifications={notifications}
                  error={notificationError}
                  onDismiss={(id) => void dismissNotification(id)}
                  onDismissAll={() => void dismissAllNotifications()}
                  onNavigate={(link) => {
                    setNotificationsOpen(false)
                    router.push(link)
                  }}
                />
              </div>
            )}
          </div>

          <div ref={profileRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((open) => !open)
                setNotificationsOpen(false)
              }}
              aria-label="Open profile menu"
              aria-expanded={profileOpen}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-warm-200 bg-white px-1.5 hover:bg-warm-50"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#fbf0e3] text-[10px] font-semibold text-[#944a15]">
                {currentUser?.initials ?? 'GA'}
              </span>
              <span className="hidden max-w-24 truncate text-[11px] font-medium text-warm-800 lg:inline">
                {currentUser?.firstName ?? 'Profile'}
              </span>
              <ChevronDown className="h-3 w-3 text-warm-500" />
            </button>
            {profileOpen && (
              <div className="absolute right-0 top-10 z-50 w-56 overflow-hidden rounded-xl border border-warm-200 bg-white shadow-lg">
                <div className="border-b border-warm-100 px-3 py-2.5">
                  <p className="truncate text-xs font-semibold text-warm-900">{currentUser?.fullName ?? 'Staff member'}</p>
                  <p className="truncate text-[11px] text-warm-500">{currentUser?.email ?? ''}</p>
                  <p className="mt-1 text-[10px] text-warm-500">{currentUser?.roleName ?? 'Hotel staff'}</p>
                </div>
                <div className="p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false)
                      router.push('/staff')
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-xs text-warm-700 hover:bg-warm-100"
                  >
                    <UserRound className="h-3.5 w-3.5" />
                    Staff profile
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-xs text-rose-700 hover:bg-rose-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>
    </>
  )
}
