'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import {
  CalendarPlus, BedDouble, Sparkles,
  Wrench, Users
} from 'lucide-react'

const actions = [
  {
    label: 'New Booking',
    href: '/bookings/new',
    icon: CalendarPlus,
    gradient: 'gradient-azure',
    shadow: 'shadow-azure',
    text: 'text-white',
  },
  {
    label: 'Room Status',
    href: '/rooms',
    icon: BedDouble,
    gradient: 'bg-emerald-500',
    shadow: '',
    text: 'text-white',
  },
  {
    label: 'Housekeeping',
    href: '/housekeeping',
    icon: Sparkles,
    gradient: 'gradient-gold',
    shadow: 'shadow-gold',
    text: 'text-white',
  },
  {
    label: 'Maintenance',
    href: '/maintenance',
    icon: Wrench,
    gradient: 'bg-rose-500',
    shadow: '',
    text: 'text-white',
  },
  {
    label: 'Guests',
    href: '/guests',
    icon: Users,
    gradient: 'bg-slate-700',
    shadow: '',
    text: 'text-white',
  },
]

export default function QuickActions() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="dashboard-card rounded-xl p-4"
    >
      <h3 className="mb-3 text-sm font-semibold text-warm-900">Quick actions</h3>
      <div className="grid grid-cols-3 gap-2">
        {actions.map((action, idx) => {
          const Icon = action.icon
          return (
            <motion.div
              key={action.label}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 + idx * 0.05 }}
            >
              <Link
                href={action.href}
                className={`flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-lg px-2 py-2 ${action.gradient} ${action.shadow} transition-opacity hover:opacity-90`}
              >
                <Icon className={`h-4 w-4 ${action.text}`} />
                <span className={`text-[10px] font-semibold ${action.text} text-center leading-tight`}>
                  {action.label}
                </span>
              </Link>
            </motion.div>
          )
        })}
      </div>
    </motion.div>
  )
}