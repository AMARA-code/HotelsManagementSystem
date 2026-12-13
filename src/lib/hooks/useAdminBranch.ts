'use client'

import { useContext } from 'react'
import { AdminBranchContext } from '@/components/layout/AdminBranchProvider'

export function useAdminBranch() {
  const context = useContext(AdminBranchContext)
  if (!context) {
    throw new Error('useAdminBranch must be used within AdminBranchProvider.')
  }
  return context
}
