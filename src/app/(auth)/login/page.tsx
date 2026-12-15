'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { ADMIN_EMAIL } from '@/lib/constants/admin'
import AuthShell from '@/components/auth/AuthShell'
import { Button } from '@/components/ui/button'

function getSafeReturnPath(value: string | null) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return null
  const url = new URL(value, window.location.origin)
  return url.origin === window.location.origin ? `${url.pathname}${url.search}${url.hash}` : null
}

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [fieldError, setFieldError] = useState<string | null>(null)

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoading(true)
    setFieldError(null)
    try {
      const supabase = createClient()
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })

      if (error) {
        const isCredentialsError =
          error.message.toLowerCase().includes('invalid login credentials') ||
          error.message.toLowerCase().includes('invalid credentials') ||
          error.message.toLowerCase().includes('wrong password') ||
          error.status === 400
        const errorMessage = isCredentialsError
          ? 'Incorrect email or password. Please try again.'
          : error.message

        setFieldError(errorMessage)
        toast.error(errorMessage)
        return
      }

      const signedInEmail = data.user?.email ?? email
      const { data: staff } = await supabase
        .from('staff')
        .select('staff_id')
        .eq('email', signedInEmail)
        .eq('is_active', true)
        .maybeSingle()
      toast.success('Welcome back!')
      const isAdminEmail = signedInEmail.toLowerCase() === ADMIN_EMAIL.toLowerCase()
      const returnPath = getSafeReturnPath(new URLSearchParams(window.location.search).get('next'))
      router.push(staff || isAdminEmail ? '/dashboard' : returnPath ?? '/')
      router.refresh()
    } catch {
      const message = 'Something went wrong. Please try again.'
      setFieldError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Sign in to your account"
      description="Sign in to view your stays, manage bookings, or access your Grand Azure account."
    >
      <form onSubmit={handleLogin} className="space-y-4">
        {fieldError && (
          <p
            role="alert"
            className="rounded-lg border border-[#e7c7bd] bg-[#fbf1ed] px-3.5 py-3 text-sm text-[#8b4435]"
          >
            {fieldError}
          </p>
        )}

        <div className="space-y-1.5">
          <label htmlFor="login-email" className="text-xs font-medium text-[#5f5148]">
            Email address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9a8d82]" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                setFieldError(null)
              }}
              placeholder="you@grandazure.com"
              required
              className="h-10 w-full rounded-lg border border-white/80 bg-white/70 pl-10 pr-3.5 text-sm text-[#49352b] outline-none transition placeholder:text-[#8f8378] focus:border-[#9a6b45] focus:bg-white/85 focus:ring-2 focus:ring-[#9a6b45]/15"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="login-password" className="text-xs font-medium text-[#5f5148]">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9a8d82]" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                setFieldError(null)
              }}
              placeholder="Enter your password"
              required
              className="h-10 w-full rounded-lg border border-white/80 bg-white/70 pl-10 pr-11 text-sm text-[#49352b] outline-none transition placeholder:text-[#8f8378] focus:border-[#9a6b45] focus:bg-white/85 focus:ring-2 focus:ring-[#9a6b45]/15"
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
        </div>

        <div className="flex items-center justify-between gap-3">
          <label htmlFor="remember-me" className="flex items-center gap-2 text-xs text-[#75685e]">
            <input
              id="remember-me"
              type="checkbox"
              className="h-4 w-4 rounded border-[#cfc5b9] accent-[#74533b]"
            />
            Remember me
          </label>
          <Link
            href="/forgot-password"
            className="text-xs font-medium text-[#805a3d] transition hover:text-[#5a3a2e]"
          >
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          disabled={loading}
          aria-busy={loading}
          className="mx-auto flex h-9 w-full max-w-[220px] gap-2 rounded-lg px-4 text-sm text-white"
        >
          {loading ? 'Signing in…' : 'Sign in'}
          {!loading && <ArrowRight className="h-4 w-4" />}
        </Button>
      </form>

      <div className="mt-6 border-t border-[#eee9e2] pt-5">
        <Link
          href="/"
          className="flex h-9 items-center justify-center rounded-lg border border-[#ded7cf] text-sm font-medium text-[#5a3a2e] transition hover:bg-[#f7f4ef]"
        >
          Browse as a guest
        </Link>
        <p className="mt-5 text-center text-sm text-[#75685e]">
          Need a guest account?{' '}
          <Link
            href="/signup"
            onClick={(event) => {
              const next = new URLSearchParams(window.location.search).get('next')
              if (!next) return
              event.preventDefault()
              router.push(`/signup?next=${encodeURIComponent(next)}`)
            }}
            className="font-medium text-[#805a3d] hover:text-[#5a3a2e]"
          >
            Create one
          </Link>
        </p>
      </div>
    </AuthShell>
  )
}
