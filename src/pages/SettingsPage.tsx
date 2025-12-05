import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAppState, type SubscriptionTier } from '../context/AppState'
import { uploadAvatar } from '../services/storage.service'
// import { deleteAccount } from '../services/auth.service' // TODO: Re-implement deleteAccount function
import { getTierLimits, clampToLimits, getDefaultSettingsForTier } from '../utils/tierLimits'
import * as db from '../services/database.service'
import '../styles/settings.css'

const AVATAR_ACCEPT = '.png,.jpg,.jpeg,.gif,.webp'

// Admin user IDs - Add your admin user IDs here
// You can find your user ID in Supabase Dashboard → Authentication → Users
const ADMIN_USER_IDS = [
  '95ce4480-2328-4e89-944a-e3bef56b5f83',
  'f482a74a-1596-4e2c-9b6f-b021c115dd85',
]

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

export default function SettingsPage() {
  const navigate = useNavigate()
  const { profile, setProfile, settings, setSettings, setTheme, subscription, setSubscription } = useAppState()
  const [nameInput, setNameInput] = useState(profile.name)
  const [avatarPreview, setAvatarPreview] = useState(profile.avatarUrl || '')
  const [savingProfile, setSavingProfile] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [signoutError, setSignoutError] = useState<string | null>(null)
  const [isEditingName, setIsEditingName] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  useEffect(() => {
    setNameInput(profile.name)
    setAvatarPreview(profile.avatarUrl || '')
  }, [profile.name, profile.avatarUrl])

  // Check if user is admin
  useEffect(() => {
    async function checkAdmin() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          setIsAdmin(ADMIN_USER_IDS.includes(user.id))
        }
      } catch (error) {
        console.error('[Settings] Error checking admin:', error)
      }
    }
    checkAdmin()
  }, [])

  // Enforce tier limits and set tier-based defaults when subscription changes
  useEffect(() => {
    const tierDefaults = getDefaultSettingsForTier(subscription)
    
    // If user upgraded and still has free tier defaults, set to tier defaults
    const shouldUpdateQuiz = settings.quizQuestions === 3 && subscription !== 'free'
    const shouldUpdateFlashcards = settings.flashcardsPerSet === 5 && subscription !== 'free'
    
    // Also clamp to ensure values are within limits
    const currentQuiz = clampToLimits(subscription, 'quizQuestions', 
      shouldUpdateQuiz ? tierDefaults.quizQuestions : settings.quizQuestions)
    const currentFlashcards = clampToLimits(subscription, 'flashcards', 
      shouldUpdateFlashcards ? tierDefaults.flashcardsPerSet : settings.flashcardsPerSet)
    
    if (currentQuiz !== settings.quizQuestions || currentFlashcards !== settings.flashcardsPerSet) {
      setSettings({ 
        quizQuestions: currentQuiz,
        flashcardsPerSet: currentFlashcards 
      })
    }
  }, [subscription]) // Only run when subscription changes

  // Refresh subscription from database periodically and on mount
  useEffect(() => {
    async function refreshSubscription() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          const latestSubscription = await db.getSubscription(user.id)
          console.log('[Settings] Refreshed subscription from DB:', latestSubscription)
          if (latestSubscription !== subscription) {
            await setSubscription(latestSubscription)
          }
        }
      } catch (error) {
        console.error('[Settings] Error refreshing subscription:', error)
      }
    }
    
    // Refresh immediately on mount
    refreshSubscription()
    
    // Set up periodic refresh every 3 seconds while on this page
    const interval = setInterval(refreshSubscription, 3000)
    return () => clearInterval(interval)
  }, [subscription, setSubscription])

  const handleSlider = (key: 'quizQuestions' | 'flashcardsPerSet') =>
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const value = Number(event.target.value)
      const clampedValue = clampToLimits(subscription, key === 'quizQuestions' ? 'quizQuestions' : 'flashcards', value)
      setSettings({ [key]: clampedValue })
    }

  const handleDifficultyChange = (difficulty: typeof settings.quizDifficulty) => {
    setSettings({ quizDifficulty: difficulty })
  }

  const toggleTheme = () => {
    setTheme(settings.theme === 'light' ? 'dark' : 'light')
  }


  async function handleAvatarChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    // Validate file type
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp']
    if (!validTypes.includes(file.type)) {
      alert('Please select a valid image file (PNG, JPG, GIF, or WebP)')
      return
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      alert('Image size must be less than 5MB')
      return
    }

    // Show preview immediately
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      setAvatarPreview(result)
    }
    reader.readAsDataURL(file)

    // IMPORTANT: Upload immediately when file is selected
    setUploadingAvatar(true)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        const uploadedUrl = await uploadAvatar(user.id, file)
        if (uploadedUrl) {
          setAvatarPreview(uploadedUrl)
          // Save profile immediately with new avatar URL
          await setProfile({ 
            avatarUrl: uploadedUrl,
            onboarded: true 
          })
          console.log('[Settings] Avatar uploaded and saved immediately:', uploadedUrl)
        } else {
          alert('Failed to upload profile photo. Please try again.')
          // Revert to previous avatar
          setAvatarPreview(profile.avatarUrl || '')
        }
      }
    } catch (error) {
      console.error('[Settings] Error uploading avatar:', error)
      alert('Failed to upload profile photo. Please try again.')
      // Revert to previous avatar
      setAvatarPreview(profile.avatarUrl || '')
    } finally {
      setUploadingAvatar(false)
    }
    
    // Clear the file input so user can select the same file again if needed
    event.target.value = ''
  }

  function handleEditName() {
    setIsEditingName(true)
    setNameInput(profile.name)
  }

  async function handleSaveProfile() {
    if (!nameInput.trim()) return

    setSavingProfile(true)

    // Save profile with name (avatar is already saved when file was selected)
    await setProfile({ 
      name: nameInput.trim(), 
      avatarUrl: avatarPreview || undefined,
      onboarded: true 
    })
    
    console.log('[Settings] Profile saved', { 
      name: nameInput.trim(), 
      avatarUrl: avatarPreview ? 'URL saved' : 'no avatar',
      hasAvatar: !!avatarPreview
    })
    
    setSavingProfile(false)
    setIsEditingName(false)
  }

  function handleCancelEdit() {
    setIsEditingName(false)
    setNameInput(profile.name)
  }

  async function handleSignOut() {
    setSignoutError(null) // Clear any previous errors
    try {
      const { error } = await supabase.auth.signOut()
      if (error) {
        setSignoutError(error.message)
        return
      }
      setProfile({ name: 'ClarifyIt Learner', avatarUrl: undefined, onboarded: false })
      navigate('/')
    } catch (err) {
      console.error('Sign out error:', err)
      setSignoutError('Failed to sign out. Please try again.')
    }
  }

  async function handleDeleteAccount() {
    setDeleting(true)
    setDeleteError(null)
    
    // TODO: Re-implement deleteAccount function
    // const result = await deleteAccount()
    
    // Temporary: Show error until deleteAccount is implemented
    setDeleteError('Account deletion is temporarily unavailable. Please contact support.')
    setDeleting(false)
    
    /* Original code (commented out until deleteAccount is implemented):
    if (result.success) {
      // Account deleted successfully
      setProfile({ name: 'ClarifyIt Learner', avatarUrl: undefined, onboarded: false })
      navigate('/')
      // Show success message
      alert('Your account has been deleted successfully. All your data has been removed.')
    } else {
      // Show error
      setDeleteError(result.error || 'Failed to delete account. Please try again or contact support.')
      setDeleting(false)
    }
    */
  }

  return (
    <div className="settings-page">
      <section className="settings-section profile">
        <div className="profile-photo-section">
          <div className="profile-photo-container">
            <label 
              className="profile-photo" 
              title="Tap to change photo" 
              style={{ cursor: 'pointer', position: 'relative' }}
            >
              {uploadingAvatar && (
                <div style={{ 
                  position: 'absolute', 
                  inset: 0, 
                  display: 'grid', 
                  placeItems: 'center',
                  background: 'rgba(0,0,0,0.3)',
                  borderRadius: '50%',
                  zIndex: 10
                }}>
                  <span className="material-symbols-outlined" style={{ color: 'white', fontSize: '2rem' }}>
                    hourglass_empty
                  </span>
                </div>
              )}
              {avatarPreview ? <img src={avatarPreview} alt="Profile preview" /> : <span>{profile.name.charAt(0)}</span>}
              <input 
                type="file" 
                accept={AVATAR_ACCEPT}
                hidden 
                onChange={handleAvatarChange} 
                disabled={uploadingAvatar} 
              />
            </label>
            {subscription !== 'free' && (
              <div className="pro-badge">
                <span className="material-symbols-outlined">workspace_premium</span>
                <span>{subscription.includes('premium') ? 'Premium' : 'Pro'}</span>
              </div>
            )}
          </div>
        </div>
        <div className="profile-name-section">
          {isEditingName ? (
            <div className="profile-name-input-container">
              <input
                id="profile-name"
                type="text"
                value={nameInput}
                onChange={(event) => setNameInput(event.target.value)}
                placeholder="Your name"
                className="profile-name-input"
                autoFocus
              />
              <button
                type="button"
                className="profile-name-save-icon"
                onClick={handleSaveProfile}
                disabled={savingProfile || uploadingAvatar || !nameInput.trim()}
                title="Save name"
              >
                <span className="material-symbols-outlined">{savingProfile || uploadingAvatar ? 'hourglass_empty' : 'check'}</span>
              </button>
              <button
                type="button"
                className="profile-name-cancel-icon"
                onClick={handleCancelEdit}
                disabled={savingProfile}
                title="Cancel"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
          ) : (
            <div 
              className="profile-name-display-container"
              onClick={handleEditName}
              style={{ cursor: 'pointer' }}
              title="Tap to edit name"
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  handleEditName()
                }
              }}
            >
              <span className="profile-name-text">{profile.name}</span>
            </div>
          )}
        </div>
      </section>

      <section className="settings-section subscription">
        <h2>Subscription</h2>
        <p className="plan-label">
          You&apos;re on the {formatSubscriptionTier(subscription)} plan.
        </p>
        <p className="plan-copy">
          {subscription === 'free' 
            ? 'Upgrade to Pro or Premium for more features and faster AI results.'
            : subscription.includes('premium')
            ? 'You have access to all Premium features.'
            : 'Upgrade to Premium for even more features and priority support.'}
        </p>
        <div className="subscription-actions">
          <button type="button" className="ghost" onClick={() => navigate('/history')}>
            View History &amp; Projects
          </button>
          <button type="button" className="primary" onClick={() => navigate('/pricing')}>
            Upgrade Now See Plans
          </button>
          {subscription !== 'free' && (
            <button type="button" className="secondary" onClick={() => navigate('/cancel-subscription')}>
              Cancel Subscription
            </button>
          )}
        </div>
      </section>

      <section className="settings-section">
        <h2>Appearance</h2>
        <div className="setting-row">
          <div>
            <h3>Theme</h3>
            <p>Switch between light and dark mode.</p>
          </div>
          <button
            type="button"
            className={`theme-toggle ${settings.theme}`}
            onClick={toggleTheme}
            aria-label="Toggle theme"
          >
            <span className="material-symbols-outlined">{settings.theme === 'light' ? 'light_mode' : 'dark_mode'}</span>
          </button>
        </div>
      </section>

      <section className="settings-section">
        <h2>Content Generation</h2>
        {(() => {
          const limits = getTierLimits(subscription)
          const quizLimits = limits.quizQuestions
          const flashcardLimits = limits.flashcardsPerSet
          
          return (
            <>
              <div className="slider-row">
                <div className="slider-label">
                  <h3>Quiz Questions: {settings.quizQuestions}</h3>
                  <p>Number of questions generated per quiz. {subscription === 'free' && '(Upgrade for more)'}</p>
                </div>
                <input
                  type="range"
                  min={quizLimits.min}
                  max={quizLimits.max}
                  value={settings.quizQuestions}
                  onChange={handleSlider('quizQuestions')}
                />
              </div>
              <div className="slider-row">
                <div className="slider-label">
                  <h3>Flashcards: {settings.flashcardsPerSet}</h3>
                  <p>How many flashcards are created from each analysis. {subscription === 'free' && '(Upgrade for more)'}</p>
                </div>
                <input
                  type="range"
                  min={flashcardLimits.min}
                  max={flashcardLimits.max}
                  value={settings.flashcardsPerSet}
                  onChange={handleSlider('flashcardsPerSet')}
                />
              </div>
            </>
          )
        })()}
        <div className="difficulty-row">
          <h3>Quiz Difficulty</h3>
          <div className="pill-toggle">
            {(['easy', 'medium', 'hard'] as const).map((difficulty) => (
              <button
                key={difficulty}
                type="button"
                className={settings.quizDifficulty === difficulty ? 'active' : ''}
                onClick={() => handleDifficultyChange(difficulty)}
              >
                {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}
              </button>
            ))}
          </div>
        </div>
        <div className="select-row">
          <label htmlFor="output-language">
            <h3>Output Language</h3>
            <p>Choose the default language for AI output.</p>
          </label>
          <select
            id="output-language"
            value={settings.outputLanguage}
            onChange={(event) => setSettings({ outputLanguage: event.target.value })}
          >
            <option>English</option>
            <option>Spanish</option>
            <option>Arabic</option>
            <option>French</option>
          </select>
        </div>
      </section>

      <section className="settings-section">
        <h2>Help &amp; Support</h2>
        <div className="link-list">
          <a href="mailto:info@clarifyit.app">Email Us</a>
          <Link to="/terms">Terms of Service</Link>
          <Link to="/privacy">Privacy Policy</Link>
        </div>
      </section>

      {isAdmin && (
        <section className="settings-section">
          <h2>Admin</h2>
          <button type="button" className="primary" onClick={() => navigate('/admin')}>
            Admin Panel
          </button>
        </section>
      )}

      <section className="settings-section danger">
        <h2>Account</h2>
        <button 
          type="button" 
          className="danger-button sign-out-button" 
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            handleSignOut()
          }}
        >
          Sign Out
        </button>
        {signoutError ? <p className="error-text">{signoutError}</p> : null}
      </section>

      {/* Separate Delete Account section at the bottom */}
      <section className="settings-section danger-zone">
        <h2>Delete Account</h2>
        <p className="danger-zone-warning">
          Permanently delete your account and all associated data. This action cannot be undone.
        </p>
        <button 
          type="button" 
          className="delete-account-link" 
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            setShowDeleteModal(true)
          }}
        >
          Delete Account
        </button>
        {deleteError ? <p className="error-text">{deleteError}</p> : null}
      </section>

      {/* Account Deletion Confirmation Modal */}
      {showDeleteModal && (
        <div className="modal-overlay" onClick={() => !deleting && setShowDeleteModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Delete Account</h2>
            <p>Are you sure you want to delete your account? This action cannot be undone.</p>
            <p className="warning-text">
              <strong>This will permanently delete:</strong>
            </p>
            <ul className="warning-list">
              <li>Your profile and settings</li>
              <li>All your projects and saved work</li>
              <li>Your study history and progress</li>
              <li>Your subscription (if active)</li>
              <li>All other account data</li>
            </ul>
            <div className="modal-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setShowDeleteModal(false)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="danger-button"
                onClick={handleDeleteAccount}
                disabled={deleting}
                style={{
                  backgroundColor: '#dc2626',
                  color: '#ffffff'
                }}
              >
                {deleting ? 'Deleting...' : 'Delete Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
