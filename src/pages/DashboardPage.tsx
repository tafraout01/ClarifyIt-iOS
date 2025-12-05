import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAppState, type SubscriptionTier } from '../context/AppState'
import * as db from '../services/database.service'
import { generateStudySchedule } from '../services/coach.service'
import AddGoalModal from '../components/AddGoalModal'
import AppStoreBanner from '../components/AppStoreBanner'
import dashboardLogo from '../assets/icon-512x512.png'
import '../styles/dashboard.css'

const tips = [
  'Explain a complex topic aloud as if teaching it to someone new.',
  'Alternate between subjects to improve retention and reduce fatigue.',
  'After 45 minutes of studying, take a 5-minute break!',
]

const DEFAULT_NAME = 'ClarifyIt Learner'

export default function DashboardPage() {
  const navigate = useNavigate()
  const {
    profile,
    setProfile,
    studyGoals,
    addGoal,
    toggleGoal,
    removeGoal,
    studyPlan,
    setStudyPlan,
    projects,
    setActiveProject,
    studyMinutesBySubject,
    subscription,
    setSubscription,
  } = useAppState()
  const [showGoalModal, setShowGoalModal] = useState(false)
  const [plannerLoading, setPlannerLoading] = useState(false)
  const [tipIndex, setTipIndex] = useState(0)

  useEffect(() => {
    let mounted = true
    async function fetchUser() {
      const { data } = await supabase.auth.getUser()
      if (!mounted) return
      
      // Only process if user hasn't been onboarded yet
      if (profile.onboarded) return
      
      // Check for pending name from email/password signup
      const pendingName = localStorage.getItem('pending_user_name')
      if (pendingName) {
        setProfile({ name: pendingName, onboarded: true })
        localStorage.removeItem('pending_user_name')
        return
      }
      
      if (data.user?.email) {
        // Check if user came from OAuth (Google/Apple)
        const isOAuth = data.user.app_metadata?.provider !== 'email'
        let userName = DEFAULT_NAME
        
        if (isOAuth) {
          // Try to get name from user_metadata (OAuth providers often provide full_name)
          const fullName = data.user.user_metadata?.full_name || 
                          data.user.user_metadata?.name || 
                          data.user.user_metadata?.display_name
          
          if (fullName) {
            userName = fullName.trim()
          } else {
            // Generate name from email as fallback
            const baseName = data.user.email.split('@')[0] || DEFAULT_NAME
            userName = baseName.replace(/[-_.]/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase())
          }
        } else {
          // Email/password user without pending name - generate from email
          const baseName = data.user.email.split('@')[0] || DEFAULT_NAME
          userName = baseName.replace(/[-_.]/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase())
        }
        
        // Automatically set the name without showing modal
        setProfile({ name: userName, onboarded: true })
        localStorage.removeItem('is_oauth_user')
      } else {
        // No email available - use default name
        setProfile({ name: DEFAULT_NAME, onboarded: true })
      }
    }
    fetchUser()
    return () => {
      mounted = false
    }
  }, [profile.onboarded, setProfile])

  useEffect(() => {
    const id = window.setInterval(() => {
      setTipIndex((prev) => (prev + 1) % tips.length)
    }, 12000)
    return () => window.clearInterval(id)
  }, [])

  // Refresh subscription from database periodically and on mount
  useEffect(() => {
    async function refreshSubscription() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          const latestSubscription = await db.getSubscription(user.id)
          console.log('[Dashboard] Refreshed subscription from DB:', latestSubscription)
          if (latestSubscription !== subscription) {
            await setSubscription(latestSubscription)
          }
        }
      } catch (error) {
        console.error('[Dashboard] Error refreshing subscription:', error)
      }
    }
    
    // Refresh immediately on mount
    refreshSubscription()
    
    // Set up periodic refresh every 3 seconds while on this page
    const interval = setInterval(refreshSubscription, 3000)
    return () => clearInterval(interval)
  }, [subscription, setSubscription])

  // Check for pause reminder
  const [pauseReminder, setPauseReminder] = useState<{ endDate: string; show: boolean } | null>(null)
  useEffect(() => {
    async function checkPauseReminder() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (user && subscription === 'free') {
          const pausedUntil = await db.getSubscriptionPause(user.id)
          if (pausedUntil) {
            const pauseEnd = new Date(pausedUntil)
            const now = new Date()
            const daysUntilEnd = Math.ceil((pauseEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
            
            // Show reminder if pause ends within 7 days or has already ended
            if (daysUntilEnd <= 7) {
              setPauseReminder({
                endDate: pausedUntil,
                show: true
              })
            }
          }
        }
      } catch (error) {
        console.error('[Dashboard] Error checking pause reminder:', error)
      }
    }
    checkPauseReminder()
  }, [subscription])

  const studyMinutes = useMemo(() => {
    const entries = Object.entries(studyMinutesBySubject)
    const total = entries.reduce((acc, [, minutes]) => acc + minutes, 0)
    const segments: Array<{ subject: string; minutes: number; percentage: number; offset: number }> = []
    let cumulative = 0
    entries.forEach(([subject, minutes]) => {
      const percentage = total ? (minutes / total) * 100 : 0
      segments.push({ subject, minutes, percentage, offset: -cumulative })
      cumulative += percentage
    })
    return { entries: segments, total }
  }, [studyMinutesBySubject])

  async function handleSuggestPlan() {
    setPlannerLoading(true)
    try {
      const plan = await generateStudySchedule(projects.map((project) => project.name))
      setStudyPlan(plan)
    } finally {
      setPlannerLoading(false)
    }
  }

  const isPro = subscription !== 'free'

  /**
   * Format subscription tier for display
   * Converts tier codes like 'pro_monthly' to user-friendly names like 'Pro Monthly'
   */
  function formatSubscriptionTier(tier: SubscriptionTier): string {
    switch (tier) {
      case 'free':
        return 'Free'
      case 'pro_monthly':
        return 'Pro Monthly'
      case 'pro_annual':
        return 'Pro Annual'
      case 'premium_monthly':
        return 'Premium Monthly'
      case 'premium_annual':
        return 'Premium Annual'
      default:
        return 'Free'
    }
  }

  return (
    <div className="dashboard">
      <AppStoreBanner />
      <section className="dashboard-logo-section">
        <img 
          src={dashboardLogo} 
          alt="ClarifyIt" 
          className="dashboard-logo"
        />
      </section>
      <section className="profile-card">
        <div className="avatar-container">
          <div 
            className="avatar" 
            aria-hidden
            onClick={() => navigate('/settings')}
            style={{ cursor: 'pointer' }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                navigate('/settings')
              }
            }}
          >
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt="Profile" />
            ) : (
              profile.name.charAt(0).toUpperCase()
            )}
          </div>
          <h1 className="profile-greeting">Welcome back, {profile.name || DEFAULT_NAME}!</h1>
        </div>
      </section>

      <section className="analysis-button-card">
        <button 
          type="button" 
          className="analysis-button"
          onClick={() => navigate('/analysis')}
        >
          <span className="material-symbols-outlined">auto_graph</span>
          <div>
            <h3><span className="subtitle-badge">Start New Analysis</span></h3>
            <p>Upload documents, paste text, or add audio to generate summaries, flashcards, and quizzes</p>
          </div>
        </button>
      </section>

      {pauseReminder?.show && (
        <section className="subscription-card" style={{
          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.1), rgba(124, 58, 237, 0.1))',
          border: '2px solid rgba(99, 102, 241, 0.3)'
        }}>
          <h2>Subscription Pause Reminder</h2>
          <p className="plan">
            Your subscription pause ends on {new Date(pauseReminder.endDate).toLocaleDateString()}
          </p>
          <p className="copy">
            Your subscription will automatically restart soon. You can reactivate now or wait for auto-restart.
          </p>
          <div className="subscription-actions">
            <button type="button" className="primary" onClick={() => navigate('/pricing')}>
              Reactivate Now
            </button>
            <button 
              type="button" 
              className="ghost" 
              onClick={() => setPauseReminder({ ...pauseReminder, show: false })}
            >
              Dismiss
            </button>
          </div>
        </section>
      )}

      {!isPro ? (
        <section className="subscription-card">
          <h2>Subscription</h2>
          <p className="plan">You&apos;re on the {formatSubscriptionTier(subscription)} plan.</p>
          <p className="copy">Upgrade to Pro for unlimited projects and faster AI results.</p>
          <div className="subscription-actions">
            <button type="button" className="ghost" onClick={() => navigate('/pricing')}>
              See Plans
            </button>
            <button type="button" className="primary" onClick={() => navigate('/pricing')}>
              Upgrade Now (Monthly)
            </button>
          </div>
        </section>
      ) : null}

      {projects.length === 0 ? (
        <section className="no-projects-card">
          <button type="button" className="primary no-projects-button" onClick={() => navigate('/history')}>
            No Projects Yet. Analyze a document and save it to see your history here. View Project History
          </button>
        </section>
      ) : null}

      <section className="goals-card">
        <header>
          <h2><span className="subtitle-badge">Weekly Goals</span></h2>
        </header>
        <div className="goals-header-actions">
          <button type="button" onClick={() => setShowGoalModal(true)}>
            <span className="material-symbols-outlined">add</span>
            Add Goal
          </button>
        </div>
        <ul>
          {studyGoals.map((goal) => (
            <li key={goal.id}>
              <label>
                <input
                  type="checkbox"
                  checked={goal.completed}
                  onChange={() => toggleGoal(goal.id)}
                />
                <span className={goal.completed ? 'completed' : ''}>{goal.text}</span>
              </label>
              <button type="button" onClick={() => removeGoal(goal.id)} aria-label="Delete goal">
                <span className="material-symbols-outlined">delete</span>
              </button>
            </li>
          ))}
          {!studyGoals.length && <li className="empty">No goals yet. Create one to stay on track!</li>}
        </ul>
      </section>

      <section className="planner-card">
        <div className="planner-header">
          <h2><span className="subtitle-badge">AI Study Planner</span></h2>
          <button type="button" onClick={handleSuggestPlan} disabled={plannerLoading}>
            <span className="material-symbols-outlined">auto_awesome</span>
            {plannerLoading ? 'Thinking…' : 'Suggest My Schedule'}
          </button>
        </div>
        <div className="plan-list">
          {studyPlan.length ? (
            studyPlan.map((item) => (
              <article key={item.id}>
                <div className="icon-pill">
                  <span className="material-symbols-outlined">{item.icon}</span>
                </div>
                <div>
                  <h3>{item.task}</h3>
                  <p>{item.day}</p>
                </div>
              </article>
            ))
          ) : (
            <p className="empty">Ask the Coach AI to build a personalized schedule for you.</p>
          )}
        </div>
      </section>

      <section className="stats-card" role="button" tabIndex={0} onClick={() => navigate('/history')} onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          navigate('/history')
        }
      }}>
        <h2><span className="subtitle-badge">Time Studied</span></h2>
        <p className="stats-hint">Tap to view your saved projects and progress details.</p>
        <div className="stats-body">
          <div className="donut" data-total={studyMinutes.total}>
            <svg viewBox="0 0 36 36">
              {studyMinutes.entries.map((entry, index) => (
                <circle
                  key={entry.subject}
                  className={`donut-segment c-${(index % 5) + 1}`}
                  cx="18"
                  cy="18"
                  r="16"
                  strokeDasharray={`${entry.percentage} ${100 - entry.percentage}`}
                  strokeDashoffset={entry.offset}
                />
              ))}
            </svg>
            <div className="donut-label">
              <span>{studyMinutes.total}</span>
              <small>mins</small>
            </div>
          </div>
          <ul className="stats-legend">
            {studyMinutes.entries.map((entry, index) => (
              <li key={entry.subject} className={`c-${(index % 5) + 1}`}>
                <span className="dot" />
                <div>
                  <strong>{entry.subject}</strong>
                  <p>{entry.minutes} mins</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="recent-card">
        <h2><span className="subtitle-badge">Time to Review!</span></h2>
        <div className="recent-list">
          {projects.length ? (
            projects.slice(0, 3).map((project) => (
              <button
                key={project.id}
                type="button"
                onClick={() => {
                  setActiveProject(project.id)
                  navigate('/analysis')
                }}
              >
                <span className="material-symbols-outlined">book_2</span>
                <div>
                  <h3>{project.name}</h3>
                  <p>{new Date(project.createdAt).toLocaleString()}</p>
                </div>
              </button>
            ))
          ) : (
            <p className="empty">Analyze a document and save it to see your history here.</p>
          )}
        </div>
      </section>

      <section className="tip-card">
        <h2><span className="subtitle-badge">Study Tip of the Day</span></h2>
        <p>“{tips[tipIndex]}”</p>
      </section>

      {projects.length === 0 && (
        <section className="cta-card">
          <h2>No Projects Yet</h2>
          <p>Analyze a document and save it to see your history here.</p>
          <button type="button" className="primary" onClick={() => navigate('/history')}>
            View Project History
          </button>
        </section>
      )}

      {showGoalModal ? (
        <AddGoalModal onClose={() => setShowGoalModal(false)} onSubmit={addGoal} />
      ) : null}
    </div>
  )
}

