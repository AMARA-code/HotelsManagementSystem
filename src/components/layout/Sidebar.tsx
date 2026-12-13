'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect } from 'react'
import { navigation } from '@/lib/constants/navigation'
import { cn } from '@/lib/utils/cn'
import BrandMark from '@/components/guest-portal/BrandMark'

type SidebarProps = {
  collapsed: boolean
  mobileOpen: boolean
  onMobileClose: () => void
}

function SidebarNavigation({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean
  onNavigate?: () => void
}) {
  const pathname = usePathname()
  const activeHref = navigation
    .flatMap((section) => section.items)
    .map((item) => item.href)
    .filter((href) =>
      pathname === href || (href !== '/dashboard' && pathname.startsWith(`${href}/`))
    )
    .sort((left, right) => right.length - left.length)[0]

  return (
    <nav aria-label="Admin navigation" className="flex-1 space-y-4 overflow-y-auto px-2.5 py-3">
      {navigation.map((section) => (
        <section key={section.title}>
          {!collapsed && (
            <h2 className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-warm-500">
              {section.title}
            </h2>
          )}
          <div className="space-y-0.5">
            {section.items.map((item) => {
              const active = activeHref === item.href
              const Icon = item.icon

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  aria-label={collapsed ? item.name : undefined}
                  title={collapsed ? item.name : undefined}
                  className={cn(
                    'group relative flex h-9 min-w-0 items-center rounded-lg px-2.5 text-[13px] font-medium transition-colors',
                    collapsed ? 'justify-center px-0' : 'gap-2.5',
                    active
                      ? 'bg-[#fbf0e3] text-[#944a15]'
                      : 'text-warm-700 hover:bg-warm-100 hover:text-warm-900'
                  )}
                >
                  {active && <span className="absolute inset-y-1 left-0 w-0.5 rounded-r bg-primary" />}
                  <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-primary' : item.color)} />
                  {!collapsed && <span className="nav-label min-w-0 truncate">{item.name}</span>}
                </Link>
              )
            })}
          </div>
        </section>
      ))}
    </nav>
  )
}

export default function Sidebar({
  collapsed,
  mobileOpen,
  onMobileClose,
}: SidebarProps) {
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileOpen])

  useEffect(() => {
    if (!mobileOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onMobileClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [mobileOpen, onMobileClose])

  return (
    <>
      <motion.aside
        animate={{ width: collapsed ? 64 : 240 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className="admin-sidebar fixed bottom-0 left-0 top-14 z-40 hidden flex-col border-r border-warm-200 bg-white md:flex"
      >
        <Link
          href="/dashboard"
          aria-label="Grand Azure dashboard"
          title={collapsed ? 'Grand Azure dashboard' : undefined}
          className={cn(
            'flex h-[76px] shrink-0 items-center border-b border-warm-100',
            collapsed ? 'justify-center px-2' : 'px-4'
          )}
        >
          {collapsed ? (
            <BrandMark compact className="h-10 w-10" />
          ) : (
            <>
              <BrandMark compact className="h-12 w-12 shrink-0" />
              <span className="ml-3 min-w-0">
                <span className="block truncate font-display text-lg font-semibold leading-tight text-warm-900">
                  Grand Azure
                </span>
                <span className="mt-0.5 block text-[10px] uppercase tracking-[0.12em] text-warm-500">
                  Hotels &amp; Resorts
                </span>
              </span>
            </>
          )}
        </Link>
        <SidebarNavigation collapsed={collapsed} />
        {!collapsed && (
          <div className="shrink-0 border-t border-warm-100 px-3 py-2.5">
            <p className="text-[11px] font-semibold text-warm-700">Grand Azure PMS</p>
            <p className="mt-0.5 text-[10px] text-warm-500">Hotel operations</p>
          </div>
        )}
      </motion.aside>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.button
              type="button"
              aria-label="Close navigation"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onMobileClose}
              className="fixed inset-0 top-14 z-40 bg-black/35 md:hidden"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              aria-label="Mobile admin navigation"
              className="fixed bottom-0 left-0 top-14 z-50 flex w-[280px] flex-col border-r border-warm-200 bg-white shadow-xl md:hidden"
            >
              <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-warm-100 px-4">
                <Link
                  href="/dashboard"
                  aria-label="Grand Azure dashboard"
                  onClick={onMobileClose}
                  className="inline-flex items-center"
                >
                  <BrandMark compact className="h-12 w-12 shrink-0" />
                  <span className="ml-3">
                    <span className="block font-display text-lg font-semibold leading-tight text-warm-900">
                      Grand Azure
                    </span>
                    <span className="mt-0.5 block text-[10px] uppercase tracking-[0.12em] text-warm-500">
                      Hotels &amp; Resorts
                    </span>
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={onMobileClose}
                  aria-label="Close navigation"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-warm-600 hover:bg-warm-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <SidebarNavigation collapsed={false} onNavigate={onMobileClose} />
              <div className="shrink-0 border-t border-warm-100 px-3 py-2.5">
                <p className="text-[11px] font-semibold text-warm-700">Grand Azure PMS</p>
                <p className="mt-0.5 text-[10px] text-warm-500">Hotel operations</p>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
