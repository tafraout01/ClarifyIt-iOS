import { useEffect, useRef, useState } from 'react'

interface UseScrollAnimationOptions {
  threshold?: number
  rootMargin?: string
  triggerOnce?: boolean
}

export function useScrollAnimation(options: UseScrollAnimationOptions = {}) {
  const {
    threshold = 0.05,
    rootMargin = '0px 0px -50px 0px',
    triggerOnce = true,
  } = options

  const [isVisible, setIsVisible] = useState(false)
  const elementRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    let observer: IntersectionObserver | null = null

    // Small delay to ensure DOM is ready and CSS is applied
    const timeoutId = setTimeout(() => {
      // Check if element is already visible in viewport
      const rect = element.getBoundingClientRect()
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight
      const isAlreadyVisible = rect.top < viewportHeight && rect.bottom > 0
      
      if (isAlreadyVisible) {
        // If already visible, wait a bit then trigger animation for visibility
        setTimeout(() => {
          setIsVisible(true)
        }, 300) // Small delay so user sees the animation
        return
      }

      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setIsVisible(true)
            if (triggerOnce) {
              observer?.unobserve(element)
            }
          } else if (!triggerOnce) {
            setIsVisible(false)
          }
        },
        {
          threshold,
          rootMargin,
        }
      )

      observer.observe(element)
    }, 200) // Increased delay for iOS WebView

    return () => {
      clearTimeout(timeoutId)
      if (observer && element) {
        observer.unobserve(element)
      }
    }
  }, [threshold, rootMargin, triggerOnce])

  return { elementRef, isVisible }
}

