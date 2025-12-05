import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import '../styles/admin.css'

// Admin user IDs - Add your admin user IDs here
// You can find your user ID in Supabase Dashboard → Authentication → Users
const ADMIN_USER_IDS = [
  '95ce4480-2328-4e89-944a-e3bef56b5f83',
  'f482a74a-1596-4e2c-9b6f-b021c115dd85',
]

export default function AdminPage() {
  const navigate = useNavigate()
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  
  // Form state
  const [userEmail, setUserEmail] = useState('')
  const [selectedTier, setSelectedTier] = useState<'pro_monthly' | 'pro_annual'>('pro_monthly')
  const [durationMonths, setDurationMonths] = useState(6)
  const [notes, setNotes] = useState('')
  const [granting, setGranting] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Check if user is admin
  useEffect(() => {
    async function checkAdmin() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        
        if (!user) {
          navigate('/login')
          return
        }
        
        // Check if user is admin
        const admin = ADMIN_USER_IDS.includes(user.id)
        setIsAdmin(admin)
        
        if (!admin) {
          // Not an admin, redirect to dashboard
          navigate('/dashboard')
          return
        }
        
        setLoading(false)
      } catch (error) {
        console.error('[Admin] Error checking admin:', error)
        navigate('/dashboard')
      }
    }
    
    checkAdmin()
  }, [navigate])

  // Grant Pro access
  async function handleGrantAccess() {
    if (!userEmail.trim()) {
      setMessage({ type: 'error', text: 'Please enter an email address' })
      return
    }
    
    if (!selectedTier || !durationMonths) {
      setMessage({ type: 'error', text: 'Please select tier and duration' })
      return
    }
    
    setGranting(true)
    setMessage(null)
    
    try {
      // Get current user's JWT token
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session?.access_token) {
        setMessage({ type: 'error', text: 'Not logged in. Please log in again.' })
        setGranting(false)
        return
      }
      
      // Call admin-grant-pro function
      const response = await fetch('https://ixuncdnqgctstxquioum.supabase.co/functions/v1/admin-grant-pro', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userEmail: userEmail.trim(),
          tier: selectedTier,
          durationMonths: durationMonths,
          notes: notes.trim() || undefined,
        }),
      })
      
      const result = await response.json()
      
      if (!response.ok) {
        setMessage({ type: 'error', text: result.error || result.message || 'Failed to grant access' })
        setGranting(false)
        return
      }
      
      const expiresDate = result.expiresAt ? new Date(result.expiresAt).toLocaleDateString() : 'N/A'
      setMessage({ 
        type: 'success', 
        text: `✅ Successfully granted ${selectedTier === 'pro_monthly' ? 'Pro Monthly' : 'Pro Annual'} access for ${durationMonths} months to ${userEmail}. Expires: ${expiresDate}` 
      })
      
      // Reset form
      setUserEmail('')
      setNotes('')
      setGranting(false)
    } catch (error) {
      console.error('[Admin] Error granting access:', error)
      setMessage({ type: 'error', text: 'Error granting access. Please try again.' })
      setGranting(false)
    }
  }

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-loading">Loading...</div>
      </div>
    )
  }

  if (!isAdmin) {
    return null
  }

  return (
    <div className="admin-page">
      <div className="admin-header">
        <h1>Admin Panel</h1>
        <p>Grant Pro access to users</p>
      </div>

      <div className="admin-section">
        <h2>Grant Pro Access</h2>
        <p className="admin-description">Enter user email, select tier and duration, then grant access.</p>
        
        <div className="admin-form">
          <div className="admin-form-group">
            <label>User Email *</label>
            <input
              type="email"
              value={userEmail}
              onChange={(e) => setUserEmail(e.target.value)}
              placeholder="user@example.com"
              disabled={granting}
              required
            />
          </div>

          <div className="admin-form-row">
            <div className="admin-form-group">
              <label>Subscription Tier *</label>
              <select
                value={selectedTier}
                onChange={(e) => setSelectedTier(e.target.value as 'pro_monthly' | 'pro_annual')}
                disabled={granting}
              >
                <option value="pro_monthly">Pro Monthly</option>
                <option value="pro_annual">Pro Annual</option>
              </select>
            </div>

            <div className="admin-form-group">
              <label>Duration (Months) *</label>
              <select
                value={durationMonths}
                onChange={(e) => setDurationMonths(Number(e.target.value))}
                disabled={granting}
              >
                <option value={1}>1 Month</option>
                <option value={3}>3 Months</option>
                <option value={6}>6 Months</option>
                <option value={12}>12 Months</option>
                <option value={24}>24 Months</option>
              </select>
            </div>
          </div>

          <div className="admin-form-group">
            <label>Notes (Optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Beta tester, Early adopter"
              disabled={granting}
            />
          </div>

          <button
            onClick={handleGrantAccess}
            disabled={granting || !userEmail.trim()}
            className="admin-grant-button"
          >
            {granting ? 'Granting Access...' : 'Grant Pro Access'}
          </button>
        </div>
      </div>

      {message && (
        <div className={`admin-message ${message.type}`}>
          {message.text}
        </div>
      )}
    </div>
  )
}

