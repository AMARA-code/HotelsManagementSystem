'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { Mail, ArrowRight, Sparkles, CheckCircle2, RotateCcw, Lock, Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import VeloraPalaceLoader from '@/components/ui/VeloraPalaceLoader'

type Step = 'request' | 'sent' | 'reset' | 'success'

export default function ForgotPasswordPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [step, setStep] = useState<Step>('request')
  const [email, setEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [bootstrapping, setBootstrapping] = useState(true)

  // Hardcoded to the deployed Vercel domain — works on every device.
  // The path /forgot-password matches src/app/(auth)/forgetpassword/forgot-password/page.tsx
  // because Next.js strips route groups like (auth) and the parent folder name
  // is not part of the URL — only the innermost segment "forgot-password" is.
  const appUrl = 'https://grand-azure-hotels-system.vercel.app'
  const resetRedirectUrl = `${appUrl}/forgot-password?step=reset`

  useEffect(() => {
    const bootstrapRecovery = async () => {
      setBootstrapping(true)
      try {
        const supabase = createClient()

        // ── FIX 3: Handle PKCE "code" param (Supabase default since v2.x)
        // Supabase emails a link like: /forgot-password?code=xxxx
        // exchangeCodeForSession() converts it into an active session.
        const code = searchParams.get('code')
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code)
          if (error) {
            toast.error('Reset link is invalid or expired. Please request a new one.')
            setStep('request')
          } else {
            // ── FIX 4: After exchanging the code, remove it from the URL
            // so that a page refresh doesn't try to exchange the same
            // (now-consumed) code again, which would error out.
            router.replace('/forgot-password?step=reset')
            setStep('reset')
          }
          return
        }

        // ── FIX 5: Handle legacy implicit-flow hash tokens
        // Older Supabase setups (or "implicit" flow in Supabase dashboard)
        // append #access_token=...&type=recovery to the URL instead of ?code=.
        if (typeof window !== 'undefined' && window.location.hash) {
          const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
          const hashType = hash.get('type')
          const accessToken = hash.get('access_token')
          const refreshToken = hash.get('refresh_token')

          if (hashType === 'recovery' && accessToken && refreshToken) {
            const { error } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            })
            if (!error) {
              // Clean the hash from the URL
              router.replace('/forgot-password?step=reset')
              setStep('reset')
              return
            }
          }
        }

        // ── FIX 6: Handle ?step=reset when the code was already exchanged
        // (i.e. after router.replace above on a subsequent render)
        const stepParam = searchParams.get('step')
        if (stepParam === 'reset') {
          // Confirm there's actually a valid session before showing the form.
          // Without this check, someone could manually type ?step=reset and
          // see the password form with no active session, causing a 403 later.
          const { data: { session } } = await supabase.auth.getSession()
          if (session) {
            setStep('reset')
          } else {
            toast.error('Your reset session has expired. Please request a new link.')
            setStep('request')
          }
        }
      } finally {
        setBootstrapping(false)
      }
    }

    bootstrapRecovery()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // Run once on mount only — searchParams are read synchronously inside

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: resetRedirectUrl,
      })
      if (error) { toast.error(error.message); return }
      setStep('sent')
    } catch {
      toast.error('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    setLoading(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: resetRedirectUrl,
      })
      if (error) { toast.error(error.message); return }
      toast.success('Reset link resent to your inbox.')
    } finally {
      setLoading(false)
    }
  }

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPassword !== confirmPassword) { toast.error('Passwords do not match.'); return }
    if (newPassword.length < 8) { toast.error('Password must be at least 8 characters.'); return }
    setLoading(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) { toast.error(error.message); return }
      // Sign out all other sessions so old sessions can't be reused
      await supabase.auth.signOut({ scope: 'others' })
      setStep('success')
    } catch {
      toast.error('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const inputClass = 'w-full pl-11 pr-4 py-3 rounded-xl border border-white/80 bg-white/70 text-[#49352b] placeholder:text-[#9b8d81] focus:outline-none focus:ring-2 focus:ring-[#c9703a]/20 focus:border-[#c9703a] hover:border-[#c9703a]/40 transition-all duration-200 text-sm'
  const passwordInputClass = 'w-full pl-11 pr-12 py-3 rounded-xl border border-white/80 bg-white/70 text-[#49352b] placeholder:text-[#9b8d81] focus:outline-none focus:ring-2 focus:ring-[#c9703a]/20 focus:border-[#c9703a] hover:border-[#c9703a]/40 transition-all duration-200 text-sm'

  const btnPrimaryStyle = {
    background: '#c2610c',
    boxShadow: '0 4px 14px rgba(194,97,12,0.22)',
  }

  // ── FIX 7: Show a loading state while bootstrapping to avoid
  // a flash of the "request" form before the session is confirmed.
  if (bootstrapping) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: '#f7f6f3' }}
      >
        <div className="flex flex-col items-center gap-3">
          <VeloraPalaceLoader variant="inline" subtitle="" />
          <p className="text-sm font-medium text-[#5f5148]">Verifying reset link…</p>
        </div>
      </div>
    )
  }

  return (
    <main
      className="relative flex min-h-screen items-center justify-center overflow-x-hidden bg-cover bg-center bg-no-repeat px-4 py-8 sm:px-6 sm:py-10"
      style={{
        backgroundImage:
          "linear-gradient(180deg, rgba(42, 28, 20, 0.3) 0%, rgba(42, 28, 20, 0.42) 100%), url('/images/hotels/islamabad-hero.jpg')",
      }}
    >
        <motion.div
          className="relative z-10 w-full max-w-[560px] rounded-[26px] border border-white/45 bg-[#fffaf2]/60 px-5 py-5 shadow-[0_24px_70px_rgba(42,28,20,0.28)] backdrop-blur-xl sm:rounded-[30px] sm:px-9 sm:py-6"
        >
            <AnimatePresence mode="wait">

              {/* ── STEP 1: Request ── */}
              {step === 'request' && (
                <motion.div
                  key="request"
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -24 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <div className="h-px w-5 bg-[#c9703a]" />
                    <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#c9703a]">Account Recovery</span>
                  </div>
                  <h2 className="font-display text-3xl font-normal leading-tight tracking-tight text-[#49352b]">
                    Reset Your<br /><span>Password</span>
                  </h2>
                  <p className="mt-1.5 mb-5 text-sm leading-relaxed text-[#5f5148]">
                    Enter your registered email and we&apos;ll send a secure reset link straight to your inbox.
                  </p>

                  <div className="flex items-center gap-3 mb-5">
                    <div className="h-px flex-1 bg-gradient-to-r from-transparent to-stone-200" />
                    <div className="w-1.5 h-1.5 rotate-45 bg-[#c9703a]" />
                    <div className="h-px flex-1 bg-gradient-to-l from-transparent to-stone-200" />
                  </div>

                  <form onSubmit={handleRequestReset} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5f5148]">Registered Email</label>
                      <div className="relative group">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-300 transition-colors group-focus-within:text-[#c9703a]" />
                        <input
                          type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@grandazure.com" required
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="flex items-start gap-3 px-4 py-3.5 rounded-2xl bg-amber-50 border border-amber-200/70">
                      <div className="w-5 h-5 rounded-full bg-amber-200 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-amber-700 text-[10px] font-bold">i</span>
                      </div>
                      <p className="text-xs text-amber-700 leading-relaxed">
                        A reset link will be sent to your inbox. Check your spam folder if you don&apos;t see it. The link expires in 5 minutes.
                      </p>
                    </div>

                    <motion.button
                      whileHover={{ scale: 1.01, y: -1 }} whileTap={{ scale: 0.99 }}
                      type="submit" disabled={loading}
                      className="mx-auto flex h-9 w-full max-w-[220px] items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60"
                      style={btnPrimaryStyle}
                    >
                      {loading ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <>
                          Send Reset Link
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-white/20">
                            <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </>
                      )}
                    </motion.button>
                  </form>

                  <p className="mt-6 text-center text-sm text-[#5f5148]">
                    Remembered it?{' '}
                    <Link href="/login" className="font-semibold text-[#c9703a] hover:text-[#8b5a3c] transition-colors">Back to sign in</Link>
                  </p>
                </motion.div>
              )}

              {/* ── STEP 2: Email Sent ── */}
              {step === 'sent' && (
                <motion.div
                  key="sent"
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -24 }}
                  transition={{ duration: 0.3 }}
                  className="flex flex-col items-center text-center"
                >
                  <motion.div
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
                    className="w-20 h-20 rounded-3xl flex items-center justify-center mb-5 shadow-md"
                    style={{
                      background: 'linear-gradient(160deg, #ffffff 0%, #faf6f2 100%)',
                      border: '1px solid rgba(220,200,180,0.5)',
                      boxShadow: '0 0 0 1px rgba(255,255,255,0.9), 0 8px 24px rgba(160,130,100,0.10)',
                    }}
                  >
                    <Mail className="h-9 w-9 text-[#c9703a]" />
                  </motion.div>

                  <div className="flex items-center gap-2 mb-3 justify-center">
                    <div className="h-px w-5 bg-[#c9703a]" />
                    <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#c9703a]">Email Sent</span>
                    <div className="h-px w-5 bg-[#c9703a]" />
                  </div>
                  <h2 className="font-display text-3xl font-normal leading-tight tracking-tight text-[#49352b] mb-2">
                    Check Your<br /><span>Inbox</span>
                  </h2>
                  <p className="text-sm leading-relaxed text-[#5f5148] mb-6 max-w-sm">
                    We&apos;ve sent a secure reset link to{' '}
                    <span className="font-semibold text-[#c9703a]">{email}</span>.
                    The link expires in 5 minutes.
                  </p>

                  <motion.button
                    whileHover={{ scale: 1.01, y: -1 }} whileTap={{ scale: 0.99 }}
                    onClick={handleResend} disabled={loading}
                    className="mx-auto flex h-9 w-full max-w-[220px] items-center justify-center gap-2 rounded-lg border border-[#c2610c] px-4 text-sm font-semibold text-[#c2610c] transition hover:bg-[#c2610c] hover:text-white disabled:opacity-50 group"
                  >
                    {loading ? (
                      <div className="w-4 h-4 border-2 border-[#c2610c]/30 border-t-[#c2610c] rounded-full animate-spin" />
                    ) : (
                      <><RotateCcw className="h-4 w-4" /> Resend Email</>
                    )}
                  </motion.button>

                  <p className="mt-5 text-sm text-[#5f5148]">
                    <Link href="/login" className="font-semibold text-[#c9703a] hover:text-[#8b5a3c] transition-colors">← Back to sign in</Link>
                  </p>
                </motion.div>
              )}

              {/* ── STEP 3: Reset Password ── */}
              {step === 'reset' && (
                <motion.div
                  key="reset"
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -24 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <div className="h-px w-5 bg-[#c9703a]" />
                    <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#c9703a]">New Password</span>
                  </div>
                  <h2 className="font-display text-3xl font-normal leading-tight tracking-tight text-[#49352b]">
                    Create a New<br /><span>Password</span>
                  </h2>
                  <p className="mt-1.5 mb-5 text-sm leading-relaxed text-[#5f5148]">
                    Choose a strong password to secure your Grand Azure account.
                  </p>

                  <div className="flex items-center gap-3 mb-5">
                    <div className="h-px flex-1 bg-gradient-to-r from-transparent to-stone-200" />
                    <div className="w-1.5 h-1.5 rotate-45 bg-[#c9703a]" />
                    <div className="h-px flex-1 bg-gradient-to-l from-transparent to-stone-200" />
                  </div>

                  <form onSubmit={handleResetPassword} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5f5148]">New Password</label>
                      <div className="relative group">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-300 transition-colors group-focus-within:text-[#c9703a]" />
                        <input
                          type={showNew ? 'text' : 'password'} value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Min. 8 characters" required minLength={8}
                          className={passwordInputClass}
                        />
                        <button type="button" onClick={() => setShowNew(!showNew)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-stone-300 hover:text-[#c9703a] transition-colors">
                          {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5f5148]">Confirm Password</label>
                      <div className="relative group">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-300 transition-colors group-focus-within:text-[#c9703a]" />
                        <input
                          type={showConfirm ? 'text' : 'password'} value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Repeat your password" required
                          className={`w-full pl-11 pr-12 py-3.5 rounded-2xl border bg-white/70 text-[#49352b] placeholder:text-[#9b8d81] focus:outline-none focus:ring-2 transition-all duration-200 text-sm ${
                            confirmPassword && confirmPassword !== newPassword
                              ? 'border-red-300 focus:ring-red-200/40 focus:border-red-400'
                              : confirmPassword && confirmPassword === newPassword
                              ? 'border-emerald-300 focus:ring-emerald-200/40 focus:border-emerald-400'
                              : 'border-white/80 bg-white/70 focus:ring-[#c9703a]/20 focus:border-[#c9703a] hover:border-[#c9703a]/40'
                          }`}
                        />
                        <button type="button" onClick={() => setShowConfirm(!showConfirm)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-stone-300 hover:text-[#c9703a] transition-colors">
                          {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      {confirmPassword && confirmPassword !== newPassword && (
                        <p className="text-[11px] text-red-500 font-medium pl-1">Passwords do not match</p>
                      )}
                      {confirmPassword && confirmPassword === newPassword && (
                        <p className="text-[11px] text-emerald-600 font-medium pl-1 flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Passwords match
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { text: '8+ characters',     color: 'bg-rose-50   border-rose-200/70   text-rose-700'   },
                        { text: 'Uppercase letter',  color: 'bg-sky-50    border-sky-200/70    text-sky-700'    },
                        { text: 'Number included',   color: 'bg-violet-50 border-violet-200/70 text-violet-700' },
                        { text: 'Special character', color: 'bg-amber-50  border-amber-200/70  text-amber-700'  },
                      ].map((tip) => (
                        <div key={tip.text} className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[11px] font-medium ${tip.color}`}>
                          <Sparkles className="h-2.5 w-2.5 flex-shrink-0" />{tip.text}
                        </div>
                      ))}
                    </div>

                    <motion.button
                      whileHover={{ scale: 1.01, y: -1 }} whileTap={{ scale: 0.99 }}
                      type="submit" disabled={loading}
                      className="mx-auto flex h-9 w-full max-w-[220px] items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60"
                      style={btnPrimaryStyle}
                    >
                      {loading ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <>
                          Update Password
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-white/20">
                            <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </>
                      )}
                    </motion.button>
                  </form>
                </motion.div>
              )}

              {/* ── STEP 4: Success ── */}
              {step === 'success' && (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4 }}
                  className="flex flex-col items-center text-center py-4"
                >
                  <motion.div
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 180, delay: 0.15 }}
                    className="w-24 h-24 rounded-3xl flex items-center justify-center mb-6"
                    style={{
                      background: 'linear-gradient(135deg, #d77a20 0%, #c2610c 100%)',
                      boxShadow: '0 4px 14px rgba(194,97,12,0.22), 0 0 0 1px rgba(255,255,255,0.9)',
                    }}
                  >
                    <ShieldCheck className="h-11 w-11 text-white" />
                  </motion.div>

                  <div className="flex items-center gap-2 mb-3 justify-center">
                    <div className="h-px w-5 bg-[#c9703a]" />
                    <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#c9703a]">All Done</span>
                    <div className="h-px w-5 bg-[#c9703a]" />
                  </div>
                  <h2 className="font-display text-3xl font-normal leading-tight tracking-tight text-[#49352b] mb-3">
                    Password<br /><span>Updated!</span>
                  </h2>
                  <p className="text-sm leading-relaxed text-[#5f5148] mb-8 max-w-xs">
                    Your password has been successfully updated. You can now sign in with your new credentials.
                  </p>

                  <div className="w-full space-y-2 mb-7">
                    {[
                      { text: 'Password updated successfully',        color: 'bg-emerald-50 border-emerald-200/70 text-emerald-700' },
                      { text: 'All active sessions were invalidated', color: 'bg-sky-50    border-sky-200/70    text-sky-700'    },
                      { text: 'Your account is now fully secured',    color: 'bg-violet-50 border-violet-200/70 text-violet-700' },
                    ].map((item, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 * i + 0.3 }}
                        className={`flex items-center gap-3 px-4 py-3 rounded-2xl border text-xs font-medium ${item.color}`}
                      >
                        <CheckCircle2 className="h-4 w-4 flex-shrink-0" />{item.text}
                      </motion.div>
                    ))}
                  </div>

                  <motion.div className="w-full" whileHover={{ scale: 1.01, y: -1 }} whileTap={{ scale: 0.99 }}>
                    <Link
                      href="/login"
                      className="mx-auto flex h-9 w-full max-w-[220px] items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold text-white transition"
                      style={btnPrimaryStyle}
                    >
                      Sign In Now
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-white/20">
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </Link>
                  </motion.div>
                </motion.div>
              )}

            </AnimatePresence>
        </motion.div>
    </main>
  )
}