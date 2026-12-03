'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Sidebar from '@/components/layout/Sidebar'
import Topbar from '@/components/layout/Topbar'
import VeloraPalaceLoader from '@/components/ui/VeloraPalaceLoader'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)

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
    <div className="dashboard-theme min-h-screen bg-white overflow-x-hidden">
      <Topbar onMenuClick={() => setMobileOpen(p => !p)} />

      <div className="flex min-h-[calc(100vh-56px)]">
        <Sidebar mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />

        <div className="flex-1 flex flex-col transition-all duration-300 lg:ml-20 min-w-0">
          <main className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 sm:px-4 sm:py-5 lg:px-6 lg:py-6 animate-fade-in">
            <div className="mx-auto w-full max-w-[1600px] min-w-0">
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}