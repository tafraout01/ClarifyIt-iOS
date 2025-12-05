import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useAppState } from '../context/AppState'

// Map routes to study subjects
const ROUTE_TO_SUBJECT: Record<string, string> = {
  '/analysis': 'Analysis',
  '/math': 'Math',
  '/chat': 'Chat',
  '/flashcards': 'Flashcards',
  '/quiz': 'Quiz',
}

export function useStudyTimeTracker() {
  const location = useLocation()
  const { logStudySession, activeProjectId } = useAppState()
  const startTimeRef = useRef<number | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    const subject = ROUTE_TO_SUBJECT[location.pathname]
    if (!subject) {
      // Not a study page, clear any tracking
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      if (startTimeRef.current) {
        startTimeRef.current = null
      }
      return
    }

    // Start tracking when user enters a study page
    startTimeRef.current = Date.now()

    // Log study time every 5 minutes (300 seconds)
    intervalRef.current = setInterval(async () => {
      if (startTimeRef.current) {
        const elapsedMinutes = Math.floor((Date.now() - startTimeRef.current) / 60000) // Convert to minutes
        if (elapsedMinutes >= 5) {
          // Log 5 minutes of study time
          await logStudySession(subject, 5, activeProjectId || undefined)
          // Reset start time to continue tracking
          startTimeRef.current = Date.now()
        }
      }
    }, 5 * 60 * 1000) // Check every 5 minutes

    // Cleanup: Log remaining time when user leaves the page
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      if (startTimeRef.current) {
        const elapsedMinutes = Math.floor((Date.now() - startTimeRef.current) / 60000)
        if (elapsedMinutes >= 1) {
          // Only log if user spent at least 1 minute
          logStudySession(subject, elapsedMinutes, activeProjectId || undefined)
        }
        startTimeRef.current = null
      }
    }
  }, [location.pathname, logStudySession, activeProjectId])
}

