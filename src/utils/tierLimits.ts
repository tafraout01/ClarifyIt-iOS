import type { SubscriptionTier } from '../context/AppState'

export interface TierLimits {
  flashcardsPerSet: { min: number; max: number }
  quizQuestions: { min: number; max: number }
  audioTranscription: boolean
  mathProblemsPerMonth: number
  studyToolkitsPerMonth: number
  chatMessagesPerMonth: number
}

export const TIER_LIMITS: Record<SubscriptionTier, TierLimits> = {
  free: {
    flashcardsPerSet: { min: 3, max: 5 },
    quizQuestions: { min: 3, max: 5 },
    audioTranscription: false,
    mathProblemsPerMonth: 2,
    studyToolkitsPerMonth: 1,
    chatMessagesPerMonth: 2,
  },
  pro_monthly: {
    flashcardsPerSet: { min: 5, max: 50 },
    quizQuestions: { min: 5, max: 50 },
    audioTranscription: true,
    mathProblemsPerMonth: 8,
    studyToolkitsPerMonth: 6,
    chatMessagesPerMonth: 6,
  },
  pro_annual: {
    flashcardsPerSet: { min: 5, max: 50 },
    quizQuestions: { min: 5, max: 50 },
    audioTranscription: true,
    mathProblemsPerMonth: 8,
    studyToolkitsPerMonth: 6,
    chatMessagesPerMonth: 6,
  },
  premium_monthly: {
    flashcardsPerSet: { min: 10, max: 100 },
    quizQuestions: { min: 10, max: 100 },
    audioTranscription: true,
    mathProblemsPerMonth: 20,
    studyToolkitsPerMonth: 12,
    chatMessagesPerMonth: -1, // -1 means unlimited
  },
  premium_annual: {
    flashcardsPerSet: { min: 10, max: 100 },
    quizQuestions: { min: 10, max: 100 },
    audioTranscription: true,
    mathProblemsPerMonth: 20,
    studyToolkitsPerMonth: 12,
    chatMessagesPerMonth: -1, // -1 means unlimited
  },
}

export function getTierLimits(tier: SubscriptionTier): TierLimits {
  return TIER_LIMITS[tier] || TIER_LIMITS.free
}

export function isWithinLimits(
  tier: SubscriptionTier,
  feature: 'flashcards' | 'quizQuestions',
  value: number
): boolean {
  const limits = getTierLimits(tier)
  const featureLimits = feature === 'flashcards' ? limits.flashcardsPerSet : limits.quizQuestions
  return value >= featureLimits.min && value <= featureLimits.max
}

export function clampToLimits(
  tier: SubscriptionTier,
  feature: 'flashcards' | 'quizQuestions',
  value: number
): number {
  const limits = getTierLimits(tier)
  const featureLimits = feature === 'flashcards' ? limits.flashcardsPerSet : limits.quizQuestions
  return Math.max(featureLimits.min, Math.min(featureLimits.max, value))
}

/**
 * Get default settings for quiz questions and flashcards based on subscription tier
 */
export function getDefaultSettingsForTier(tier: SubscriptionTier): { quizQuestions: number; flashcardsPerSet: number } {
  switch (tier) {
    case 'pro_monthly':
    case 'pro_annual':
      return {
        quizQuestions: 10,
        flashcardsPerSet: 10,
      }
    case 'premium_monthly':
    case 'premium_annual':
      return {
        quizQuestions: 30,
        flashcardsPerSet: 30,
      }
    case 'free':
    default:
      return {
        quizQuestions: 3,
        flashcardsPerSet: 5,
      }
  }
}

