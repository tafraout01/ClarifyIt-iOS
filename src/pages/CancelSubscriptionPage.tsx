import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppState } from '../context/AppState'
import { supabase } from '../lib/supabase'
import * as db from '../services/database.service'
import '../styles/settings.css'

type CancellationStep = 'feedback' | 'options' | 'confirm'

export default function CancelSubscriptionPage() {
  const navigate = useNavigate()
  const { subscription, projects } = useAppState()
  const [step, setStep] = useState<CancellationStep>('feedback')
  const [feedback, setFeedback] = useState('')
  const [selectedOption, setSelectedOption] = useState<'pause' | 'downgrade' | 'cancel' | null>(null)
  const [pauseEndDate, setPauseEndDate] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [showInstructions, setShowInstructions] = useState(false)
  
  // Check dark mode for styling
  const isDarkMode = typeof document !== 'undefined' && document.documentElement.classList.contains('dark-theme')

  function handleBack() {
    if (step === 'feedback') {
      navigate('/settings')
    } else if (step === 'options') {
      setStep('feedback')
    } else {
      setStep('options')
    }
  }

  function handleFeedbackNext() {
    if (feedback.trim()) {
      // Save feedback (you can send this to your backend)
      console.log('[Cancel] User feedback:', feedback)
    }
    setStep('options')
  }

  function handleOptionSelect(option: 'pause' | 'downgrade' | 'cancel') {
    setSelectedOption(option)
    if (option === 'pause') {
      // Set default pause end date to 30 days from now
      const defaultDate = new Date()
      defaultDate.setDate(defaultDate.getDate() + 30)
      setPauseEndDate(defaultDate.toISOString().split('T')[0])
    } else {
      setStep('confirm')
    }
  }

  function handlePauseConfirm() {
    if (!pauseEndDate) {
      alert('Please select an end date for the pause period.')
      return
    }
    setStep('confirm')
  }

  async function handleFinalCancel() {
    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        alert('You must be logged in to cancel your subscription.')
        setLoading(false)
        return
      }

      if (selectedOption === 'pause') {
        // Store pause information in database
        const pauseEnd = new Date(pauseEndDate)
        console.log('[Cancel] Pausing subscription until:', pauseEnd)
        
        // Store pause info in database
        const success = await db.setSubscriptionPause(user.id, pauseEnd.toISOString())
        if (success) {
          console.log('[Cancel] Pause information stored successfully')
        }
        
        alert(`Your subscription will be paused until ${pauseEnd.toLocaleDateString()}. You'll receive a reminder to reactivate when the pause period ends.`)
        navigate('/settings', { state: { paused: true } })
        setLoading(false)
        return
      } else if (selectedOption === 'downgrade') {
        // Navigate to pricing page to downgrade
        navigate('/pricing', { state: { downgrade: true } })
        setLoading(false)
        return
      }

      // For cancellation, just show instructions
      if (selectedOption === 'cancel') {
        setLoading(false)
        setShowInstructions(true)
        return
      }
    } catch (error) {
      console.error('[Cancel] Error cancelling subscription:', error)
      alert('An error occurred. Please try again or contact support.')
    } finally {
      setLoading(false)
    }
  }

  // Calculate usage stats
  const totalProjects = projects.length
  const recentProjects = projects.filter(p => {
    const projectDate = new Date(p.createdAt)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    return projectDate > thirtyDaysAgo
  }).length

  return (
    <div className="settings-page">
      {step === 'feedback' && (
        <section className="settings-section">
          <h2>We&apos;re Sorry to See You Go</h2>
          <p className="plan-copy">
            Your feedback helps us improve. What can we do better?
          </p>
          <textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Tell us what we can improve..."
            className="feedback-textarea"
            rows={6}
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: '12px',
              border: '1px solid rgba(148, 163, 184, 0.35)',
              fontSize: '1rem',
              fontFamily: 'inherit',
              resize: 'vertical',
              marginBottom: '16px'
            }}
          />
          <div className="subscription-actions">
            <button type="button" className="ghost" onClick={handleBack}>
              Keep Subscription
            </button>
            <button type="button" className="primary" onClick={handleFeedbackNext}>
              Continue
            </button>
          </div>
        </section>
      )}

      {step === 'options' && (
        <section className="settings-section">
          <h2>Before You Go...</h2>
          <p className="plan-copy">
            Here are some options that might work better for you:
          </p>

          {/* Value Reminders */}
          <div style={{
            background: 'rgba(99, 102, 241, 0.1)',
            borderRadius: '16px',
            padding: '20px',
            marginBottom: '24px'
          }}>
            <h3 style={{ marginTop: 0, marginBottom: '12px', fontSize: '1.1rem' }}>
              Your Activity
            </h3>
            <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#6366f1' }}>
                  {totalProjects}
                </div>
                <div style={{ fontSize: '0.9rem', color: '#64748b' }}>Total Projects</div>
              </div>
              <div>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#6366f1' }}>
                  {recentProjects}
                </div>
                <div style={{ fontSize: '0.9rem', color: '#64748b' }}>This Month</div>
              </div>
            </div>
          </div>

          {/* Options */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
            <button
              type="button"
              className="primary"
              onClick={() => handleOptionSelect('pause')}
              style={{ textAlign: 'left', padding: '16px' }}
            >
              <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>Pause Subscription</div>
              <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>
                Take a break and come back later. We&apos;ll remind you when it&apos;s time to reactivate.
              </div>
            </button>

            <button
              type="button"
              className="ghost"
              onClick={() => handleOptionSelect('downgrade')}
              style={{ textAlign: 'left', padding: '16px' }}
            >
              <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>Downgrade to Free</div>
              <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>
                Keep using ClarifyIt with free tier features.
              </div>
            </button>

            <button
              type="button"
              className="secondary"
              onClick={() => handleOptionSelect('cancel')}
              style={{ textAlign: 'left', padding: '16px' }}
            >
              <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>Cancel Subscription</div>
              <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>
                Cancel your subscription. You&apos;ll keep access until the end of your billing period.
              </div>
            </button>
          </div>

          {selectedOption === 'pause' && (
            <div style={{
              background: 'rgba(99, 102, 241, 0.05)',
              borderRadius: '12px',
              padding: '16px',
              marginBottom: '16px'
            }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>
                Pause Until (Subscription will auto-restart):
              </label>
              <input
                type="date"
                value={pauseEndDate}
                onChange={(e) => setPauseEndDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '8px',
                  border: '1px solid rgba(148, 163, 184, 0.35)',
                  fontSize: '1rem',
                  fontFamily: 'inherit'
                }}
              />
              <p style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '8px', marginBottom: 0 }}>
                Your subscription will be paused until this date, then automatically restart.
              </p>
              <button
                type="button"
                className="primary"
                onClick={handlePauseConfirm}
                style={{ marginTop: '12px', width: '100%' }}
              >
                Confirm Pause
              </button>
            </div>
          )}

          <div className="subscription-actions">
            <button type="button" className="ghost" onClick={handleBack}>
              Back
            </button>
          </div>
        </section>
      )}

      {step === 'confirm' && (
        <section className="settings-section">
          <h2>Confirm {selectedOption === 'pause' ? 'Pause' : 'Cancellation'}</h2>
          <p className="plan-copy">
            {selectedOption === 'pause' && pauseEndDate && (
              <>
                Your subscription will be paused until <strong>{new Date(pauseEndDate).toLocaleDateString()}</strong>.
                You&apos;ll keep access until then, and we&apos;ll remind you to reactivate when the pause period ends.
              </>
            )}
            {selectedOption === 'cancel' && (
              <>
                Cancelling your subscription will remove access to {subscription.includes('premium') ? 'Premium' : 'Pro'} features at the end of your
                billing period. You&apos;ll keep all your projects and can reactivate anytime.
              </>
            )}
          </p>
          <div className="subscription-actions">
            <button type="button" className="ghost" onClick={handleBack}>
              Keep Subscription
            </button>
            <button
              type="button"
              className="danger-button"
              onClick={handleFinalCancel}
              disabled={loading}
            >
              {loading ? 'Processing...' : selectedOption === 'pause' ? 'Confirm Pause' : 'Yes, Cancel Subscription'}
            </button>
          </div>
        </section>
      )}

      {showInstructions && (
        <section className="settings-section" style={{
          background: isDarkMode ? 'rgba(30, 41, 59, 1)' : 'rgba(255, 255, 255, 1)',
          borderRadius: '16px',
          padding: '24px',
          marginTop: '16px',
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          maxWidth: '90%',
          width: '500px',
          zIndex: 1000,
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
          border: isDarkMode ? '1px solid rgba(148, 163, 184, 0.2)' : '1px solid rgba(148, 163, 184, 0.1)',
          color: isDarkMode ? '#f1f5f9' : '#1f2f50'
        }}>
          <h3 style={{ 
            marginTop: 0, 
            marginBottom: '16px',
            color: isDarkMode ? '#f1f5f9' : '#1f2f50'
          }}>How to Cancel Your Subscription</h3>
          <p style={{ 
            marginBottom: '16px', 
            color: isDarkMode ? '#cbd5e1' : '#475569'
          }}>
            To cancel your subscription, please follow these steps:
          </p>
          <ol style={{ 
            textAlign: 'left', 
            lineHeight: '1.8',
            paddingLeft: '20px',
            marginBottom: '16px',
            color: isDarkMode ? '#f1f5f9' : '#1f2f50'
          }}>
            <li style={{ marginBottom: '8px' }}>Open <strong style={{ color: isDarkMode ? '#f1f5f9' : '#1f2f50' }}>Settings</strong> on your iPhone/iPad</li>
            <li style={{ marginBottom: '8px' }}>Tap your <strong style={{ color: isDarkMode ? '#f1f5f9' : '#1f2f50' }}>name</strong> at the top</li>
            <li style={{ marginBottom: '8px' }}>Tap <strong style={{ color: isDarkMode ? '#f1f5f9' : '#1f2f50' }}>"Subscriptions"</strong></li>
            <li style={{ marginBottom: '8px' }}>Find <strong style={{ color: isDarkMode ? '#f1f5f9' : '#1f2f50' }}>"ClarifyIt"</strong> in the list</li>
            <li style={{ marginBottom: '8px' }}>Tap <strong style={{ color: isDarkMode ? '#f1f5f9' : '#1f2f50' }}>"Cancel Subscription"</strong></li>
          </ol>
          <p style={{ 
            marginTop: '16px', 
            fontSize: '0.9rem', 
            color: isDarkMode ? '#94a3b8' : '#64748b',
            fontStyle: 'italic'
          }}>
            Your subscription will remain active until the end of your current billing period.
          </p>
          <button
            type="button"
            className="primary"
            onClick={() => {
              setShowInstructions(false)
              navigate('/settings', { state: { cancelled: true } })
            }}
            style={{ marginTop: '16px', width: '100%' }}
          >
            Got It
          </button>
        </section>
      )}

      {showInstructions && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            zIndex: 999
          }}
          onClick={() => {
            setShowInstructions(false)
            navigate('/settings', { state: { cancelled: true } })
          }}
        />
      )}
    </div>
  )
}
