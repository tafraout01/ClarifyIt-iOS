import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import logo from '../assets/icon-512x512.png'
import '../styles/splash.css'

interface SplashScreenProps {
  onComplete: () => void
  minDisplayTime?: number
}

export default function SplashScreen({ onComplete, minDisplayTime = 2000 }: SplashScreenProps) {
  const [isVisible, setIsVisible] = useState(true)
  const isIOS = Capacitor.getPlatform() === 'ios'

  useEffect(() => {
    // Only show splash screen on iOS
    if (!isIOS) {
      onComplete()
      return
    }

    const timer = setTimeout(() => {
      setIsVisible(false)
      // Wait for fade-out animation to complete before calling onComplete
      setTimeout(() => {
        onComplete()
      }, 500) // Match animation duration
    }, minDisplayTime)

    return () => clearTimeout(timer)
  }, [onComplete, minDisplayTime, isIOS])

  // Don't render on web/Android
  if (!isIOS) return null

  return (
    <div className={`splash-screen ${isVisible ? 'visible' : 'fade-out'}`}>
      <div className="splash-content">
        <div className="splash-logo-container">
          <img src={logo} alt="ClarifyIt" className="splash-logo" />
          <div className="splash-pulse-ring"></div>
          <div className="splash-pulse-ring delay-1"></div>
          <div className="splash-pulse-ring delay-2"></div>
        </div>
      </div>
    </div>
  )
}

