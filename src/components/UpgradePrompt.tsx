import { useNavigate } from 'react-router-dom'
import type { SubscriptionTier } from '../context/AppState'
import { getTierLimits } from '../utils/tierLimits'

interface UpgradePromptProps {
  tier: SubscriptionTier
  feature: 'audio' | 'math' | 'chat' | 'toolkit'
  onDismiss?: () => void
}

export function UpgradePrompt({ tier, feature, onDismiss }: UpgradePromptProps) {
  const navigate = useNavigate()
  const limits = getTierLimits(tier)
  
  if (tier.includes('premium')) {
    return null // Premium users have all features
  }
  
  const messages: Record<typeof feature, { title: string; description: string }> = {
    audio: {
      title: 'Audio Transcription Available in Pro',
      description: 'Upgrade to Pro or Premium to transcribe audio files and include them in your study materials.',
    },
    math: {
      title: 'More Math Problems Available in Pro',
      description: `Free tier: ${limits.mathProblemsPerMonth} problems/month. Upgrade to Pro for ${getTierLimits('pro_monthly').mathProblemsPerMonth} problems/month or Premium for ${getTierLimits('premium_monthly').mathProblemsPerMonth} problems/month.`,
    },
    chat: {
      title: 'More Chat Messages Available in Pro',
      description: `Free tier: ${limits.chatMessagesPerMonth} messages/month. Upgrade to Pro for ${getTierLimits('pro_monthly').chatMessagesPerMonth} messages/month or Premium for unlimited chat.`,
    },
    toolkit: {
      title: 'More Study Toolkits Available in Pro',
      description: `Free tier: ${limits.studyToolkitsPerMonth} toolkit/month. Upgrade to Pro for ${getTierLimits('pro_monthly').studyToolkitsPerMonth} toolkits/month or Premium for ${getTierLimits('premium_monthly').studyToolkitsPerMonth} toolkits/month.`,
    },
  }
  
  const message = messages[feature]
  
  return (
    <div className="upgrade-prompt" style={{
      background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(139, 92, 246, 0.1) 100%)',
      border: '1px solid rgba(99, 102, 241, 0.3)',
      borderRadius: '12px',
      padding: '16px',
      marginBottom: '16px',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
        <span className="material-symbols-outlined" style={{ color: '#6366f1', fontSize: '24px' }}>
          workspace_premium
        </span>
        <div style={{ flex: 1 }}>
          <h3 style={{ margin: '0 0 8px 0', fontSize: '16px', fontWeight: 600, color: '#1e293b' }}>
            {message.title}
          </h3>
          <p style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#64748b' }}>
            {message.description}
          </p>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={() => navigate('/pricing')}
              style={{
                padding: '8px 16px',
                background: '#6366f1',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              View Plans
            </button>
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                style={{
                  padding: '8px 16px',
                  background: 'transparent',
                  color: '#64748b',
                  border: '1px solid rgba(100, 116, 139, 0.3)',
                  borderRadius: '8px',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Dismiss
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}


