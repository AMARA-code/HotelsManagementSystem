'use client'

import { useState, type ChangeEvent, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Eye, EyeOff, Lock, Mail, Phone, User } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import AuthShell from '@/components/auth/AuthShell'
import { Button } from '@/components/ui/button'

type SignupForm = {
  fullName: string
  email: string
  phone: string
  password: string
}

type PasswordStrength = 'empty' | 'weak' | 'fair' | 'good' | 'strong'

function getStrength(password: string): PasswordStrength {
  if (!password) return 'empty'
  let score = 0
  if (password.length >= 8) score++
  if (password.length >= 12) score++
  if (/[A-Z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++
  if (score <= 1) return 'weak'
  if (score === 2) return 'fair'
  if (score === 3) return 'good'
  return 'strong'
}

const STRENGTH_META: Record<PasswordStrength, { label: string; bars: number; color: string; text: string }> = {
  empty: { label: '', bars: 0, color: '#e5dfd6', text: 'text-[#80746a]' },
  weak: { label: 'Weak', bars: 1, color: '#9b5b4b', text: 'text-[#8b4435]' },
  fair: { label: 'Fair', bars: 2, color: '#a27a4d', text: 'text-[#805a3d]' },
  good: { label: 'Good', bars: 3, color: '#806e4e', text: 'text-[#6b5b3e]' },
  strong: { label: 'Strong', bars: 4, color: '#617b65', text: 'text-[#516a59]' },
}

const inputClass =
  'h-10 w-full rounded-lg border border-white/80 bg-white/70 pl-10 pr-3.5 text-sm text-[#49352b] outline-none transition placeholder:text-[#8f8378] focus:border-[#9a6b45] focus:bg-white/85 focus:ring-2 focus:ring-[#9a6b45]/15'

function getSafeReturnPath(value: string | null) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return null
  const url = new URL(value, window.location.origin)
  return url.origin === window.location.origin ? `${url.pathname}${url.search}${url.hash}` : null
}

export default function SignupPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState<SignupForm>({
    fullName: '',
    email: '',
    phone: '',
    password: '',
  })

  const strength = getStrength(form.password)
  const meta = STRENGTH_META[strength]

  const set = (key: keyof SignupForm) => (event: ChangeEvent<HTMLInputElement>) => {
    setForm((previous) => ({ ...previous, [key]: event.target.value }))
  }

  const handleSignup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const fullName = form.fullName.trim()
    if (!fullName) {
      toast.error('Please enter your full name.')
      return
    }

    setLoading(true)
    const supabase = createClient()
    const [firstName, ...lastNameParts] = fullName.split(/\s+/)
    const lastName = lastNameParts.join(' ')
    try {
      const { data, error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: {
            full_name: fullName,
            first_name: firstName,
            last_name: lastName,
            phone: form.phone,
          },
        },
      })
      if (error) {
        toast.error(error.message)
        return
      }

      if (data.user) {
        const { data: guestRow, error: guestErr } = await supabase
          .from('guests')
          .insert({
            first_name: firstName,
            last_name: lastName,
            email: form.email,
            phone: form.phone,
            vip_status: 'none',
            marketing_opt_in: true,
          })
          .select('guest_id')
          .single()
        if (guestErr) {
          toast.error(guestErr.message ?? 'Could not create guest profile.')
          return
        }
        if (guestRow?.guest_id != null) {
          await supabase.auth.updateUser({
            data: { guest_id: String(guestRow.guest_id) },
          })
        }
      }

      toast.success('Account created! Welcome to Grand Azure.')
      const returnPath = getSafeReturnPath(new URLSearchParams(window.location.search).get('next'))
      router.push(returnPath ?? '/my-account')
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      eyebrow="Guest registration"
      title="Create your account"
      description="Save your details for a more seamless Grand Azure experience."
    >
      <form onSubmit={handleSignup} className="space-y-3">
        <div className="space-y-1.5">
          <label htmlFor="signup-full-name" className="text-xs font-medium text-[#5f5148]">
            Full name
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9a8d82]" />
            <input
              id="signup-full-name"
              type="text"
              autoComplete="name"
              value={form.fullName}
              onChange={set('fullName')}
              placeholder="Your full name"
              required
              className={inputClass}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="signup-email" className="text-xs font-medium text-[#5f5148]">
            Email address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9a8d82]" />
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={set('email')}
              placeholder="you@example.com"
              required
              className={inputClass}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="signup-phone" className="text-xs font-medium text-[#5f5148]">
            Phone number
          </label>
          <div className="relative">
            <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9a8d82]" />
            <input
              id="signup-phone"
              type="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={set('phone')}
              placeholder="+92 300 0000000"
              required
              className={inputClass}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="signup-password" className="text-xs font-medium text-[#5f5148]">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9a8d82]" />
            <input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={form.password}
              onChange={set('password')}
              placeholder="At least 8 characters"
              required
              minLength={8}
              className={`${inputClass} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#8b7e73] transition hover:bg-[#f5f1eb] hover:text-[#5a3a2e]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {form.password && (
            <div className="flex items-center gap-2 pt-1" aria-live="polite">
              <div className="flex flex-1 gap-1" aria-label={`Password strength: ${meta.label}`}>
                {[1, 2, 3, 4].map((bar) => (
                  <span
                    key={bar}
                    className="h-1 flex-1 rounded-full"
                    style={{ backgroundColor: bar <= meta.bars ? meta.color : '#e5dfd6' }}
                  />
                ))}
              </div>
              <span className={`min-w-10 text-right text-[11px] font-medium ${meta.text}`}>
                {meta.label}
              </span>
            </div>
          )}
        </div>

        <Button
          type="submit"
          disabled={loading}
          aria-busy={loading}
          className="mx-auto flex h-9 w-full max-w-[220px] gap-2 rounded-lg px-4 text-sm text-white"
        >
          {loading ? 'Creating account…' : 'Create account'}
          {!loading && <ArrowRight className="h-4 w-4" />}
        </Button>
      </form>

      <p className="mt-4 border-t border-[#eee9e2] pt-4 text-center text-sm text-[#75685e]">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-[#805a3d] hover:text-[#5a3a2e]">
          Sign in
        </Link>
      </p>
    </AuthShell>
  )
}
