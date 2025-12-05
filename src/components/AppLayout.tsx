import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useCallback, useMemo, useState, useEffect } from 'react'
import headerLogo from '../assets/icon-512x512.png'
import '../styles/layout.css'

const NAV_ITEMS = [
  { path: '/dashboard', icon: 'home', label: 'Home' },
  { path: '/analysis', icon: 'insights', label: 'Analysis' },
  { path: '/math', icon: 'calculate', label: 'Math' },
  { path: '/chat', icon: 'chat', label: 'Chat' },
]

export default function AppLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const [historyStack, setHistoryStack] = useState<string[]>([])

  // Track navigation history
  useEffect(() => {
    setHistoryStack((prev) => {
      // Don't add duplicate consecutive entries
      if (prev[prev.length - 1] !== location.pathname) {
        return [...prev, location.pathname].slice(-10) // Keep last 10 entries
      }
      return prev
    })
  }, [location.pathname])

  // Scroll to top when navigating to a new page
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [location.pathname])

  const activePath = useMemo(() => {
    const current = NAV_ITEMS.find((item) => location.pathname.startsWith(item.path))
    return current?.path ?? '/dashboard'
  }, [location.pathname])

  const handleNav = useCallback(
    (path: string) => {
      // Always navigate, even if it's the current path
      // This allows users to go back to dashboard from settings
      navigate(path)
    },
    [navigate],
  )

  const handleHeaderLeft = () => {
    // If we have history and we're not on dashboard, go back
    if (historyStack.length > 1 && location.pathname !== '/dashboard') {
      // Remove current page from stack and navigate to previous
      const previousPath = historyStack[historyStack.length - 2]
      if (previousPath && previousPath !== location.pathname) {
        navigate(previousPath)
      } else {
        navigate(-1) // Fallback to browser back
      }
    } else {
      // Default to dashboard
      navigate('/dashboard')
    }
  }

  return (
    <div className="app-layout">
      <header className="app-layout__header">
        <div className="header-left">
          {location.pathname !== '/dashboard' && (
          <button type="button" aria-label="Go back" className="icon-button" onClick={handleHeaderLeft}>
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          )}
        </div>
        <div className="header-center">
          {location.pathname !== '/dashboard' && (
            <img 
              src={headerLogo} 
              alt="ClarifyIt" 
              className="header-logo"
            />
          )}
        </div>
        <div className="header-right">
          <Link to="/settings" aria-label="Open settings" className="icon-button">
            <span className="material-symbols-outlined">more_vert</span>
          </Link>
        </div>
      </header>

      <main className="app-layout__content">
        <Outlet />
      </main>

      {/* Bottom navigation section - All platforms */}
      <nav className="app-layout__nav">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.path}
            className={item.path === activePath ? 'active' : ''}
            type="button"
            onClick={() => handleNav(item.path)}
          >
            <span className="material-symbols-outlined">{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
