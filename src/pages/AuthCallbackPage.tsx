import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import '../styles/auth.css'

export default function AuthCallbackPage() {
  const navigate = useNavigate()
  const [processing, setProcessing] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    let processedUrl: string | null = null // Guard to prevent duplicate processing
    let isProcessing = false // Flag to prevent concurrent processing

    // PRIORITY -1: Check if session already exists (fastest path)
    // This handles the case where authentication succeeded but navigation failed
    // or when the app restarts after successful authentication
    async function checkExistingSession() {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (session && session.user) {
          console.log('[AuthCallback] ✅ Session already exists, navigating to dashboard immediately', {
            user: session.user.email,
          })
          
          // Clear any pending callback URLs and OAuth flags
          sessionStorage.removeItem('auth_callback_url')
          sessionStorage.removeItem('oauth_in_progress')
          sessionStorage.removeItem('oauth_provider')
          
          if (!mounted) return
          setProcessing(false)
          
          // Use React Router navigation to avoid full reload
          navigate('/dashboard', { replace: true })
          return true
        }
      } catch (error) {
        console.error('[AuthCallback] Error checking existing session', error)
      }
      return false
    }

    async function handleAuthCallback(url: string) {
      // Prevent processing the same URL multiple times
      if (processedUrl === url || isProcessing) {
        console.log('[AuthCallback] URL already processed or processing, skipping', url.substring(0, 50))
        return
      }
      
      // Mark as processing and remember the URL
      isProcessing = true
      processedUrl = url
      console.log('[AuthCallback] Processing URL', url)
      
      try {
        // FIRST: Check for hash fragments (deep links with tokens)
        // Deep links with tokens: clarifyit://auth-callback#access_token=...&refresh_token=...
        const hashIndex = url.indexOf('#')
        if (hashIndex !== -1) {
          const hash = url.substring(hashIndex + 1) // Get everything after #
          console.log('[AuthCallback] Found hash fragment', hash.substring(0, 50) + '...')
          
          const hashParams = new URLSearchParams(hash)
          const accessToken = hashParams.get('access_token')
          const refreshToken = hashParams.get('refresh_token')
          const errorParam = hashParams.get('error')
          const errorDescription = hashParams.get('error_description')
          
          if (errorParam) {
            throw new Error(errorDescription || errorParam || 'Authentication failed')
          }
          
          if (accessToken && refreshToken) {
            console.log('[AuthCallback] Setting session from hash tokens...')
            // Manually set the session using tokens from the hash
            // This is necessary because detectSessionInUrl is disabled for native platforms
            const { data, error: setSessionError } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            })
            
            if (setSessionError) {
              console.error('[AuthCallback] Set session error', setSessionError)
              throw setSessionError
            }
            
            if (data.session) {
              console.log('[AuthCallback] Session set successfully from hash', {
                user: data.session.user.email,
              })
              
              // Clear sessionStorage IMMEDIATELY after successful processing
              // This prevents the deep link handler from processing it again
              sessionStorage.removeItem('auth_callback_url')
              sessionStorage.removeItem('oauth_in_progress')
              sessionStorage.removeItem('oauth_provider')
              isProcessing = false
              
              if (!mounted) return
              setProcessing(false)
              
              // Navigate directly to dashboard - session is already set
              // Don't redirect to deep link again - that causes a loop
              console.log('[AuthCallback] Navigating to dashboard...')
              navigate('/dashboard', { replace: true })
              return
            } else {
              isProcessing = false
              throw new Error('Failed to set session from tokens')
            }
          }
        }
        
        // SECOND: Check for code-based flow (query parameters)
        // For deep links: clarifyit://auth-callback?code=...&state=...
        // For web: https://domain.com/auth-callback?code=...&state=...
        
        // Normalize the URL for parsing (replace custom scheme with https for URL parsing)
        const normalizedUrl = url.replace(/^clarifyit:\/\//, 'https://clarifyit.app/')
        
        // Parse the URL to get query params
        let urlObj: URL
        try {
          urlObj = new URL(normalizedUrl)
        } catch (e) {
          // If URL parsing fails, try to extract params manually
          console.warn('[AuthCallback] URL parsing failed, trying manual extraction', e)
          const match = url.match(/[?&#](code|access_token|error)=([^&]+)/)
          if (match) {
            // Extract query params (before hash if present)
            const queryPart = url.split('?')[1]?.split('#')[0] || ''
            urlObj = new URL('https://clarifyit.app/auth-callback?' + queryPart)
          } else {
            throw new Error('Invalid callback URL format')
          }
        }
        
        // Check if this is a Supabase OAuth callback with code
        const code = urlObj.searchParams.get('code')
        const errorParam = urlObj.searchParams.get('error')
        const errorDescription = urlObj.searchParams.get('error_description')
        
        if (errorParam) {
          throw new Error(errorDescription || errorParam || 'Authentication failed')
        }
        
        if (code) {
          // Exchange the code for a session
          console.log('[AuthCallback] Exchanging code for session...')
          const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(url)
          
          if (exchangeError) {
            console.error('[AuthCallback] Exchange error', exchangeError)
            // Sometimes the session is already stored, try to get it
            const { data: { session } } = await supabase.auth.getSession()
            if (session) {
              console.log('[AuthCallback] Session found after exchange error', {
                user: session.user.email,
              })
              
              // Clear sessionStorage after successful processing
              sessionStorage.removeItem('auth_callback_url')
              sessionStorage.removeItem('oauth_in_progress')
              sessionStorage.removeItem('oauth_provider')
              isProcessing = false
              
              if (!mounted) return
              setProcessing(false)
              
              // Navigate directly to dashboard - session is already set
              console.log('[AuthCallback] Navigating to dashboard after session found...')
              navigate('/dashboard', { replace: true })
              return
            }
            isProcessing = false
            throw exchangeError
          }
          
          if (data.session) {
            console.log('[AuthCallback] Session created successfully', {
              user: data.session.user.email,
            })
            
            // Clear sessionStorage IMMEDIATELY after successful processing
            sessionStorage.removeItem('auth_callback_url')
            sessionStorage.removeItem('oauth_in_progress')
            sessionStorage.removeItem('oauth_provider')
            isProcessing = false
            
            if (!mounted) return
            setProcessing(false)
            
            // Navigate directly to dashboard - session is already set
            console.log('[AuthCallback] Navigating to dashboard...')
            navigate('/dashboard', { replace: true })
            return
          }
        }
        
        // THIRD: Check if session already exists (fallback)
        const { data: { session } } = await supabase.auth.getSession()
        if (session) {
          console.log('[AuthCallback] Session already exists', {
            user: session.user.email,
          })
          
          // Clear sessionStorage IMMEDIATELY after successful processing
          sessionStorage.removeItem('auth_callback_url')
          sessionStorage.removeItem('oauth_in_progress')
          sessionStorage.removeItem('oauth_provider')
          isProcessing = false
          
          if (!mounted) return
          setProcessing(false)
          
          // Navigate directly to dashboard - session is already set
          console.log('[AuthCallback] Navigating to dashboard...')
          navigate('/dashboard', { replace: true })
          return
        }
        
        isProcessing = false
        throw new Error('No authorization code or tokens found in callback URL')
      } catch (err: any) {
        console.error('[AuthCallback] Error processing callback', err)
        isProcessing = false
        
        if (!mounted) return
        
        setError(err.message || 'Failed to complete authentication')
        setProcessing(false)
        
        // Navigate back to login after a delay
        setTimeout(() => {
          if (Capacitor.isNativePlatform()) {
            window.location.href = '/login'
          } else {
            navigate('/login', { replace: true })
          }
        }, 3000)
      }
    }

    // Function to check and process URL from all sources
    function checkAndProcessUrl() {
      if (Capacitor.isNativePlatform()) {
        // PRIORITY 1: Check sessionStorage (set by deepLinkHandler when app opens)
        // This is the primary source for deep link URLs
        const storedUrl = sessionStorage.getItem('auth_callback_url')
        if (storedUrl && storedUrl.includes('auth-callback') && storedUrl !== processedUrl) {
          console.log('[AuthCallback] Found stored URL in sessionStorage', storedUrl)
          handleAuthCallback(storedUrl)
          return true
        }
        
        // PRIORITY 2: Check current window location (for webview)
        const currentUrl = window.location.href
        if ((currentUrl.includes('auth-callback') || currentUrl.includes('code=') || currentUrl.includes('access_token=') || currentUrl.includes('#')) && currentUrl !== processedUrl) {
          console.log('[AuthCallback] Found URL in window.location', currentUrl)
          handleAuthCallback(currentUrl)
          return true
        }
      } else {
        // Web platform - use window location directly
        const currentUrl = window.location.href
        if ((currentUrl.includes('auth-callback') || currentUrl.includes('code=') || currentUrl.includes('access_token=') || currentUrl.includes('#')) && currentUrl !== processedUrl) {
          handleAuthCallback(currentUrl)
          return true
        }
      }
      return false
    }

    // Handle initial URL (if app was opened with a deep link)
    // Declare these outside so cleanup can access them
    let checkInterval: ReturnType<typeof setInterval> | null = null
    let storageListener: ((e: StorageEvent) => void) | null = null
    let timeoutId: ReturnType<typeof setTimeout> | null = null
    
    // Check for existing session first - if found, navigate immediately
    checkExistingSession().then((hasSession) => {
      if (hasSession) {
        // Session exists, exit early - don't process callback
        return
      }
      
      // Continue with callback processing only if no session exists
      processCallback()
    })
    
    function processCallback() {
      if (Capacitor.isNativePlatform()) {
        // First, check sessionStorage and window.location (fast path)
        if (checkAndProcessUrl()) {
          // URL found and processed, exit early
        } else {
          // If not found, check if we were launched with a URL (one time only)
          // This is a fallback if sessionStorage wasn't set yet
          App.getLaunchUrl().then((launchUrl) => {
            if (!mounted) return
            
            if (launchUrl?.url && launchUrl.url.includes('auth-callback') && launchUrl.url !== processedUrl) {
              console.log('[AuthCallback] App launched with URL (fallback)', launchUrl.url)
              handleAuthCallback(launchUrl.url)
              return
            }
            
            // If still not found, check again (deepLinkHandler might have stored it by now)
            if (!checkAndProcessUrl() && !processedUrl) {
              // Listen for storage events to detect when deepLinkHandler stores a new URL
              storageListener = (e: StorageEvent) => {
                if (!mounted || processedUrl) return
                if (e.key === 'auth_callback_url' && e.newValue && e.newValue.includes('auth-callback') && e.newValue !== processedUrl) {
                  console.log('[AuthCallback] Storage event: new URL stored', e.newValue)
                  handleAuthCallback(e.newValue)
                }
              }
              window.addEventListener('storage', storageListener)
              
              // Also check periodically (fallback for same-tab storage updates)
              // Note: storage events don't fire for same-tab updates, so we poll
              checkInterval = setInterval(() => {
                if (!mounted || processedUrl) {
                  if (checkInterval) clearInterval(checkInterval)
                  if (storageListener) window.removeEventListener('storage', storageListener)
                  return
                }
                if (checkAndProcessUrl()) {
                  if (checkInterval) clearInterval(checkInterval)
                  if (storageListener) window.removeEventListener('storage', storageListener)
                }
              }, 500) // Check every 500ms
              
              // Cleanup after timeout
              timeoutId = setTimeout(() => {
                if (checkInterval) clearInterval(checkInterval)
                if (storageListener) window.removeEventListener('storage', storageListener)
                if (!processedUrl && mounted) {
                  console.warn('[AuthCallback] No callback URL found after timeout')
                  setProcessing(false)
                  setError('No authentication callback found. Please try signing in again.')
                  setTimeout(() => {
                    if (Capacitor.isNativePlatform()) {
                      window.location.href = '/login'
                    } else {
                      navigate('/login', { replace: true })
                    }
                  }, 3000)
                }
              }, 3000) // Wait 3 seconds total
            }
          }).catch(() => {
            if (!mounted) return
            // No launch URL, check again
            if (!checkAndProcessUrl()) {
              console.warn('[AuthCallback] No callback URL found')
              setProcessing(false)
              setError('No authentication callback found. Please try signing in again.')
              setTimeout(() => {
                if (Capacitor.isNativePlatform()) {
                  window.location.href = '/login'
                } else {
                  navigate('/login', { replace: true })
                }
              }, 3000)
            }
          })
        }
      } else {
        // Web platform - use window location directly
        if (!checkAndProcessUrl()) {
          console.warn('[AuthCallback] No callback URL found on web')
          setProcessing(false)
          setError('No authentication callback found. Please try signing in again.')
          setTimeout(() => {
            navigate('/login', { replace: true })
          }, 3000)
        }
      }
    } // End of processCallback

    return () => {
      mounted = false
      if (checkInterval) clearInterval(checkInterval)
      if (storageListener) window.removeEventListener('storage', storageListener)
      if (timeoutId) clearTimeout(timeoutId)
    }
  }, [navigate])

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="loading-logo">ClarifyIt</div>
        {processing ? (
          <p>Signing you in…</p>
        ) : error ? (
          <>
            <p style={{ color: 'var(--color-error, #ff3b30)' }}>{error}</p>
            <p style={{ fontSize: '0.9em', marginTop: '1em' }}>Redirecting to login...</p>
          </>
        ) : (
          <p>Redirecting...</p>
        )}
      </div>
    </div>
  )
}
