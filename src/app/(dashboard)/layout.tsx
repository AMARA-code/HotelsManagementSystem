'use client'

import { Suspense, useEffect, useState, type CSSProperties } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Sidebar from '@/components/layout/Sidebar'
import Topbar from '@/components/layout/Topbar'
import AdminBranchProvider from '@/components/layout/AdminBranchProvider'
import VeloraPalaceLoader from '@/components/ui/VeloraPalaceLoader'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  useEffect(() => {
    const checkAuth = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.replace('/login'); return }
      setLoading(false)
    }
    checkAuth()
  }, [router])

  if (loading) return <VeloraPalaceLoader subtitle="Preparing your dashboard…" />

  return (
    <Suspense fallback={<VeloraPalaceLoader subtitle="Preparing your dashboard…" />}>
      <AdminBranchProvider>
        <div
          className="dashboard-theme min-h-screen overflow-x-hidden"
          style={{ '--admin-sidebar-width': sidebarCollapsed ? '64px' : '240px' } as CSSProperties}
        >
          <Topbar
            onMenuClick={() => setMobileOpen((open) => !open)}
            onSidebarToggle={() => setSidebarCollapsed((collapsed) => !collapsed)}
            sidebarCollapsed={sidebarCollapsed}
          />

          <div className="min-h-[calc(100vh-56px)]">
            <Sidebar
              collapsed={sidebarCollapsed}
              mobileOpen={mobileOpen}
              onCollapseToggle={() => setSidebarCollapsed((collapsed) => !collapsed)}
              onMobileClose={() => setMobileOpen(false)}
            />
            <main className="dashboard-main px-3 py-4 sm:px-4 lg:px-5">
              <div className="mx-auto w-full max-w-[1600px] min-w-0">
                {children}
              </div>
            </main>
          </div>
        </div>
      </AdminBranchProvider>
    </Suspense>
  )
}