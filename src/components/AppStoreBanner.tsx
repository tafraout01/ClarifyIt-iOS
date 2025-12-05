import { useState } from 'react'
import { Capacitor } from '@capacitor/core'
import '../styles/app-store-banner.css'

export default function AppStoreBanner() {
  const [dismissed, setDismissed] = useState(() => {
    // Check if user has dismissed the banner
    if (typeof window !== 'undefined') {
      return localStorage.getItem('app_store_banner_dismissed') === 'true'
    }
    return false
  })

  // Only show on web version
  if (Capacitor.isNativePlatform() || dismissed) {
    return null
  }

  const handleDismiss = () => {
    setDismissed(true)
    if (typeof window !== 'undefined') {
      localStorage.setItem('app_store_banner_dismissed', 'true')
    }
  }

  return (
    <div className="app-store-banner">
      <div className="app-store-banner-content">
        <div className="app-store-banner-text">
          <p>ClarifyIt coming soon to the <strong>App Store</strong> and <strong>Google Play</strong> for the best mobile experience.</p>
        </div>
        <button 
          type="button" 
          className="app-store-banner-close"
          onClick={handleDismiss}
          aria-label="Dismiss banner"
        >
          <span className="material-symbols-outlined">close</span>
        </button>
      </div>
    </div>
  )
}

