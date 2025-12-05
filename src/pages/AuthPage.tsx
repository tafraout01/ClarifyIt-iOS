import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Capacitor } from '@capacitor/core'
import {
  getCurrentUser,
  resetPassword,
  signInWithApple,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../services/auth.service'
import { handleError } from '../utils/errorHandler'
import { trackEvent } from '../services/analytics.service'
import { debugLog } from '../utils/debug'
import authLogo from '../assets/icon-512x512.png'
import '../styles/auth.css'

type Mode = 'login' | 'signup'

export default function AuthPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const initialMode = (params.get('mode') as Mode) || 'login'
  const [mode, setMode] = useState<Mode>(initialMode)

  // Ensure mode is 'login' if no mode param is provided
  useEffect(() => {
    if (!params.get('mode')) {
      setMode('login')
    }
  }, [params])
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setParams((prev) => {
      prev.set('mode', mode)
      return prev
    })
  }, [mode, setParams])

  useEffect(() => {
    let mounted = true
    async function checkSession() {
      const user = await getCurrentUser()
      if (mounted && user) {
        navigate('/dashboard', { replace: true })
      }
    }
    checkSession()
    return () => {
      mounted = false
    }
  }, [navigate])

  const headerTitle = useMemo(() => (mode === 'login' ? 'Welcome back' : 'Create your account'), [mode])

  function handleModeToggle(next: Mode) {
    setMode(next)
    setError(null)
    setMessage(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setMessage(null)

    if (mode === 'signup') {
      if (!fullName.trim() || !email.trim() || !password.trim()) {
        setError('Please enter your full name, email, and password.')
        return
      }
      if (password !== confirmPassword) {
        setError('Passwords must match.')
        return
      }
    } else {
      if (!email.trim() || !password.trim()) {
        setError('Please enter an email and password.')
        return
      }
    }

    try {
      setLoading(true)
      if (mode === 'login') {
        await signInWithEmail(email.trim(), password.trim())
        void trackEvent('auth_email_login_success', { method: 'email' })
        navigate('/dashboard', { replace: true })
      } else {
        const { requiresEmailConfirmation } = await signUpWithEmail(email.trim(), password.trim())
        void trackEvent('auth_email_signup_success', { requiresEmailConfirmation })
        // Store the full name in localStorage temporarily, will be saved in DashboardPage
        if (fullName.trim()) {
          localStorage.setItem('pending_user_name', fullName.trim())
        }
        if (requiresEmailConfirmation) {
          setMessage('Check your inbox to confirm your email before signing in.')
        } else {
          navigate('/dashboard', { replace: true })
        }
      }
    } catch (err: any) {
      const errorMessage = handleError(err, 'Authentication')
      setError(errorMessage)
      void trackEvent('auth_email_failure', { mode, error: errorMessage })
    } finally {
      setLoading(false)
    }
  }

  async function handleProvider(provider: 'google' | 'apple') {
    // Check if OAuth is already in progress using sessionStorage (persists across navigation)
    const oauthInProgress = sessionStorage.getItem('oauth_in_progress')
    const oauthProvider = sessionStorage.getItem('oauth_provider')
    
    if (loading || (oauthInProgress === 'true' && oauthProvider === provider)) {
      debugLog('[AuthPage] Already processing authentication, ignoring duplicate call', {
        loading,
        oauthInProgress,
        oauthProvider,
        requestedProvider: provider,
      })
      return
    }
    
    setError(null)
    setMessage(null)
    void trackEvent('auth_provider_attempt', { provider })
    try {
      setLoading(true)
      
      // Clear any previous callback URLs and set OAuth in progress flag
      sessionStorage.removeItem('auth_callback_url')
      sessionStorage.setItem('oauth_in_progress', 'true')
      sessionStorage.setItem('oauth_provider', provider)
      
      const isIOS = Capacitor.getPlatform() === 'ios'
      
      if (provider === 'google') {
        const result = await signInWithGoogle()
        // For iOS native auth, check if we have a session and navigate immediately
        // Type guard: check if result has 'session' property (native auth) vs 'url' property (OAuth redirect)
        if (isIOS && result && 'session' in result && result.session) {
          // Clear OAuth flag on immediate success
          sessionStorage.removeItem('oauth_in_progress')
          sessionStorage.removeItem('oauth_provider')
          void trackEvent('auth_provider_success', { provider, mode: 'native' })
          navigate('/dashboard', { replace: true })
          return
        }
        // For OAuth redirect flow, check if result has 'url' property
        if (result && 'url' in result && result.url) {
          // Keep OAuth flag set - will be cleared when callback completes
          setMessage('Opening Safari for authentication...')
          void trackEvent('auth_provider_redirect', { provider })
          return
        }
      } else {
        const result = await signInWithApple()
        // For iOS native auth, check if we have a session and navigate immediately
        // Type guard: check if result has 'session' property (native auth) vs 'url' property (OAuth redirect)
        if (isIOS && result && 'session' in result && result.session) {
          // Clear OAuth flag on immediate success
          sessionStorage.removeItem('oauth_in_progress')
          sessionStorage.removeItem('oauth_provider')
          void trackEvent('auth_provider_success', { provider, mode: 'native' })
          navigate('/dashboard', { replace: true })
          return
        }
        // For OAuth redirect flow, check if result has 'url' property
        if (result && 'url' in result && result.url) {
          // Keep OAuth flag set - will be cleared when callback completes
          setMessage('Opening Safari for authentication...')
          void trackEvent('auth_provider_redirect', { provider })
          return
        }
      }
      // For OAuth redirect flow (web/fallback), show message
      setMessage('Redirecting to provider…')
      void trackEvent('auth_provider_redirect', { provider, mode: 'fallback' })
    } catch (err: any) {
      // Clear OAuth flag on error
      sessionStorage.removeItem('oauth_in_progress')
      sessionStorage.removeItem('oauth_provider')
      const errorMessage = handleError(err, `${provider.charAt(0).toUpperCase() + provider.slice(1)} sign-in`)
      setError(errorMessage)
      void trackEvent('auth_provider_failure', { provider, error: errorMessage })
    } finally {
      setLoading(false)
      // Note: Don't clear OAuth flag here for OAuth redirect flow
      // It will be cleared when callback completes successfully
    }
  }

  async function handlePasswordReset() {
    if (!email.trim()) {
      setError('Enter your email above, then select "Forgot password?".')
      return
    }
    try {
      setLoading(true)
      await resetPassword(email.trim())
      setMessage('Check your email for password reset instructions.')
      void trackEvent('auth_password_reset_success')
    } catch (err: any) {
      const errorMessage = handleError(err, 'Password reset')
      setError(errorMessage)
      void trackEvent('auth_password_reset_failure', { error: errorMessage })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <Link to="/" className="auth-back-link">
        <span className="material-symbols-outlined">arrow_back</span>
        Back
      </Link>
      <div className="auth-card">
        <img 
          src={authLogo} 
          alt="ClarifyIt" 
          className="auth-logo"
        />
        <h1>{headerTitle}</h1>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'signup' ? (
            <label className="auth-field">
              <span>Full Name</span>
              <input
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Enter your full name"
                required
                autoComplete="name"
              />
            </label>
          ) : null}
          <label className="auth-field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Email"
              required
              autoComplete="email"
            />
          </label>
          <label className="auth-field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Password"
              required
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </label>
          {mode === 'signup' ? (
            <label className="auth-field">
              <span>Confirm password</span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Confirm password"
                required
                autoComplete="new-password"
              />
            </label>
          ) : (
            <button type="button" className="inline-link" onClick={handlePasswordReset} disabled={loading}>
              Forgot password?
            </button>
          )}

          <button type="submit" className="primary-auth-button" disabled={loading}>
            {loading ? 'Please wait…' : mode === 'login' ? 'Login' : 'Create account'}
          </button>
        </form>

        <div className="auth-divider">
          <span />
          <p>or</p>
          <span />
        </div>

        <div className="provider-buttons">
          <button type="button" onClick={() => handleProvider('google')} disabled={loading} className="google-sign-in-button">
            <span className="provider-logo">
              <svg width="22" height="22" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M17.64 9.20454C17.64 8.56636 17.5827 7.95272 17.4764 7.36363H9V10.845H13.8436C13.635 11.97 13.0009 12.9231 12.0477 13.5613V15.8195H14.9564C16.6582 14.2527 17.64 11.9454 17.64 9.20454Z" fill="#4285F4"/>
                <path d="M9 18C11.43 18 13.467 17.1941 14.9564 15.8195L12.0477 13.5613C11.2418 14.1013 10.2109 14.4204 9 14.4204C6.65455 14.4204 4.67182 12.8372 3.96409 10.71H0.957275V13.0418C2.43818 15.9831 5.48182 18 9 18Z" fill="#34A853"/>
                <path d="M3.96409 10.71C3.78409 10.17 3.68182 9.59317 3.68182 9C3.68182 8.40681 3.78409 7.82997 3.96409 7.28997V4.95817H0.957273C0.347727 6.17317 0 7.54772 0 9C0 10.4523 0.347727 11.8268 0.957273 13.0418L3.96409 10.71Z" fill="#FBBC05"/>
                <path d="M9 3.57954C10.3214 3.57954 11.5077 4.03363 12.4405 4.92545L15.0218 2.34409C13.4632 0.891818 11.4259 0 9 0C5.48182 0 2.43818 2.01681 0.957275 4.95818L3.96409 7.29C4.67182 5.16272 6.65455 3.57954 9 3.57954Z" fill="#EA4335"/>
              </svg>
            </span>
            Continue with Google
          </button>
          <button type="button" onClick={() => handleProvider('apple')} disabled={loading} className="apple-sign-in-button">
            <span className="provider-logo">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
              </svg>
            </span>
            Sign in with Apple
          </button>
        </div>

        <p className="auth-switch">
          {mode === 'login' ? (
            <>
              Don&apos;t have an account?{' '}
              <button type="button" onClick={() => handleModeToggle('signup')}>
                Sign up
              </button>
            </>
          ) : (
            <>
              Already registered?{' '}
              <button type="button" onClick={() => handleModeToggle('login')}>
                Log in
              </button>
            </>
          )}
        </p>

        {(error || message) && (
          <div className={`auth-alert ${error ? 'error' : 'success'}`}>
            <span className="material-symbols-outlined">{error ? 'error' : 'check_circle'}</span>
            <p>{error || message}</p>
          </div>
        )}

        <div className="auth-footer-links">
          <Link to="/terms">Terms of Service</Link>
          <Link to="/privacy">Privacy Policy</Link>
        </div>
      </div>
    </div>
  )
}

