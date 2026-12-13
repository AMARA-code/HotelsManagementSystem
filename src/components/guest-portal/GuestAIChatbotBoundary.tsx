'use client'

import { usePathname } from 'next/navigation'
import AIChatbot from '@/components/guest-portal/AIChatbot'

const ADMIN_ROUTE_PREFIXES = [
  '/dashboard',
  '/analytics',
  '/bookings',
  '/rooms',
  '/housekeeping',
  '/maintenance',
  '/conference',
  '/guests',
  '/loyalty',
  '/reviews',
  '/finance',
  '/invoices',
  '/inventory',
  '/staff',
  '/restaurants',
  '/dining',
  '/settings',
  '/login',
  '/signup',
  '/forgot-password',
  '/forgetpassword',
]

export default function GuestAIChatbotBoundary() {
  const pathname = usePathname()
  const isAdminRoute = ADMIN_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  )

  return isAdminRoute ? null : <AIChatbot />
}
