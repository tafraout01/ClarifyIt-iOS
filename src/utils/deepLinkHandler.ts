import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'

// Global deep link handler for OAuth callbacks
// This handler ONLY stores the URL in sessionStorage for AuthCallbackPage to process
// It does NOT navigate or process the URL itself to avoid conflicts
export function setupDeepLinkHandler() {
  if (!Capacitor.isNativePlatform()) {
    return
  }

  console.log('[DeepLink] Setting up deep link handler (storage only)')

  // Store URL in sessionStorage when app opens with a deep link
  // Only check once on initial launch to avoid loops
  App.getLaunchUrl()
    .then((launchUrl) => {
      if (launchUrl?.url && launchUrl.url.includes('auth-callback')) {
        console.log('[DeepLink] App launched with URL, storing in sessionStorage', launchUrl.url)
        // Store the full URL (including hash) in sessionStorage
        // AuthCallbackPage will check this and process it
        sessionStorage.setItem('auth_callback_url', launchUrl.url)
      }
    })
    .catch(() => {
      // No launch URL, which is fine
      console.log('[DeepLink] No launch URL on launch')
    })

  // Listen for app URL open events (when app is already running)
  // Store URL but let AuthCallbackPage handle navigation
  App.addListener('appUrlOpen', (data) => {
    console.log('[DeepLink] App URL opened (foreground/background)', {
      url: data.url,
      timestamp: new Date().toISOString(),
    })
    
    if (data.url.includes('auth-callback')) {
      // Check if we're already on dashboard (don't interrupt if user is already authenticated)
      if (window.location.pathname === '/dashboard') {
        console.log('[DeepLink] Already on dashboard, ignoring deep link to prevent interruption')
        return
      }
      
      // Check if this URL was already stored (prevent duplicates)
      const existingUrl = sessionStorage.getItem('auth_callback_url')
      if (existingUrl === data.url) {
        console.log('[DeepLink] This URL was already stored, skipping duplicate')
        return
      }
      
      console.log('[DeepLink] ✅ Auth callback deep link received!', data.url.substring(0, 100) + '...')
      
      // Close the Browser/Safari that was opened for OAuth
      // This prevents the Safari page from staying open and causing multiple redirects
      Browser.close().then(() => {
        console.log('[DeepLink] Browser/Safari closed successfully')
      }).catch((error) => {
        console.warn('[DeepLink] Failed to close Browser/Safari (may already be closed)', error)
      })
      
      // Store the full URL (including hash) in sessionStorage
      // AuthCallbackPage will check this and process it
      sessionStorage.setItem('auth_callback_url', data.url)
      console.log('[DeepLink] Stored URL in sessionStorage for AuthCallbackPage')
      
      // Navigate to auth callback page ONLY if we're not already there
      // Use window.location to ensure navigation happens even if React Router isn't ready
      if (window.location.pathname !== '/auth-callback') {
        console.log('[DeepLink] Navigating to /auth-callback page')
        // Use window.location.href to ensure navigation happens
        window.location.href = '/auth-callback'
      } else {
        console.log('[DeepLink] Already on /auth-callback page, AuthCallbackPage should process URL from sessionStorage')
      }
    } else {
      console.log('[DeepLink] Deep link received but not an auth callback:', data.url.substring(0, 50))
    }
  }).catch((error) => {
    console.error('[DeepLink] Error setting up appUrlOpen listener', error)
  })
}

// REMOVED: setupForegroundDeepLinkHandler
// This was causing redirect loops by repeatedly calling App.getLaunchUrl()
// when the app comes to foreground. The appStateChange listener would
// fire every time the app becomes active, causing the same URL to be
// processed multiple times and creating a navigation loop.
//
// Instead, we rely on:
// 1. App.getLaunchUrl() on initial launch (one time only)
// 2. App.addListener('appUrlOpen') for when the app is already running
// 3. AuthCallbackPage to handle all processing and navigation
export function setupForegroundDeepLinkHandler() {
  // INTENTIONALLY EMPTY - removed to prevent redirect loops
  // The appStateChange listener was causing the same URL to be processed
  // repeatedly when the app comes to foreground, creating a navigation loop
  if (!Capacitor.isNativePlatform()) {
    return
  }
  console.log('[DeepLink] Foreground handler disabled to prevent redirect loops')
}

