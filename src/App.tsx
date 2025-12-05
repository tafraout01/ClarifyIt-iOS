import { useEffect, useState, lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import SplashScreen from './components/SplashScreen'
import { AppStateProvider } from './context/AppState'
import { setupDeepLinkHandler } from './utils/deepLinkHandler'
import { Capacitor } from '@capacitor/core'
import { App as CapacitorApp } from '@capacitor/app'
import { ErrorBoundary } from './components/ErrorBoundary'
import { debugLog } from './utils/debug'

const LandingPage = lazy(() => import('./pages/LandingPage'))
const AuthPage = lazy(() => import('./pages/AuthPage'))
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'))
const TermsPage = lazy(() => import('./pages/TermsPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const AuthCallbackPage = lazy(() => import('./pages/AuthCallbackPage'))
const AnalysisPage = lazy(() => import('./pages/AnalysisPage'))
const MathPage = lazy(() => import('./pages/MathPage'))
const ChatPage = lazy(() => import('./pages/ChatPage'))
const HistoryPage = lazy(() => import('./pages/HistoryPage'))
const FlashcardsPage = lazy(() => import('./pages/FlashcardsPage'))
const QuizPage = lazy(() => import('./pages/QuizPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const PricingPage = lazy(() => import('./pages/PricingPage'))
const CancelSubscriptionPage = lazy(() => import('./pages/CancelSubscriptionPage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))

function AppContent() {
  useEffect(() => {
    // Set up deep link handler for native platforms
    // This only stores URLs in sessionStorage - AuthCallbackPage handles processing
    setupDeepLinkHandler()
    
    // For native platforms, add a one-time check when app comes to foreground
    // This catches deep links that might have been missed
    if (Capacitor.isNativePlatform()) {
      let hasCheckedForeground = false
      
      const handleAppStateChange = async () => {
        // Only check once when app comes to foreground
        if (hasCheckedForeground) return
        hasCheckedForeground = true
        
        // Small delay to ensure deep link handler has processed
        setTimeout(async () => {
          // Don't interrupt if user is already on dashboard (already authenticated)
          if (window.location.pathname === '/dashboard') {
            debugLog('[App] Already on dashboard, skipping foreground check')
            hasCheckedForeground = false
            return
          }
          
          // Check if there's a callback URL in sessionStorage that hasn't been processed
          const callbackUrl = sessionStorage.getItem('auth_callback_url')
          if (callbackUrl && callbackUrl.includes('auth-callback')) {
            debugLog('[App] Found pending callback URL when app came to foreground:', callbackUrl.substring(0, 100))
            
            // If we're not on the callback page, navigate there
            if (window.location.pathname !== '/auth-callback') {
              debugLog('[App] Navigating to /auth-callback to process pending URL')
              window.location.href = '/auth-callback'
            }
          }
          
          // Reset flag after a delay so we can check again if needed
          setTimeout(() => {
            hasCheckedForeground = false
          }, 5000)
        }, 500)
      }
      
      // Listen for app state changes (when app comes to foreground)
      CapacitorApp.addListener('appStateChange', (state: { isActive: boolean }) => {
        if (state.isActive) {
          debugLog('[App] App came to foreground, checking for pending deep links')
          handleAppStateChange()
        }
      })
      
      // Cleanup
      return () => {
        // Listener cleanup is handled by Capacitor
      }
    }
  }, [])
  
  return null
}


function SuspenseFallback() {
  return (
    <div className="app-loading">
      <p>Loading…</p>
    </div>
  )
}

function App() {
  const [showSplash, setShowSplash] = useState(true)

  return (
    <ErrorBoundary>
      {showSplash && (
        <SplashScreen 
          onComplete={() => setShowSplash(false)} 
          minDisplayTime={2500}
        />
      )}
      <AppStateProvider>
        <BrowserRouter>
          <AppContent />
          <Suspense fallback={<SuspenseFallback />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<AuthPage />} />
            <Route path="/auth-callback" element={<AuthCallbackPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/app/home" element={<Navigate to="/dashboard" replace />} />

            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/analysis" element={<AnalysisPage />} />
              <Route path="/math" element={<MathPage />} />
              <Route path="/chat" element={<ChatPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/flashcards" element={<FlashcardsPage />} />
              <Route path="/quiz" element={<QuizPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/pricing" element={<PricingPage />} />
              <Route path="/cancel-subscription" element={<CancelSubscriptionPage />} />
              <Route path="/admin" element={<AdminPage />} />
            </Route>
          </Routes>
          </Suspense>
        </BrowserRouter>
      </AppStateProvider>
    </ErrorBoundary>
  )
}

export default App 