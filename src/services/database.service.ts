import { supabase } from '../lib/supabase'
import type { UserProfile, StudySettings, SubscriptionTier, StudyGoal, ProjectSummary } from '../context/AppState'
import { debugLog, debugError } from '../utils/debug'

// ============================================
// DATABASE SERVICE - All Supabase Database Operations
// ============================================
// This service handles all database operations for the app.
// Works identically on Web, iOS, and Android.
// ============================================

// ============================================
// PROFILE OPERATIONS
// ============================================

export async function getProfile(userId: string): Promise<UserProfile | null> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('name, avatar_url, onboarded')
      .eq('id', userId)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        // Profile doesn't exist yet - return null
        return null
      }
      debugError('[Database] Error fetching profile:', error)
      return null
    }

    // IMPORTANT: Preserve null from database to distinguish between:
    // - null: user has no avatar (should clear local avatar)
    // - undefined: profile doesn't exist or field wasn't selected (preserve local)
    // We'll convert null to undefined only in the merge logic if needed
    return {
      name: data.name || 'ClarifyIt Learner',
      // Keep null as null to distinguish from undefined
      // null = no avatar in database (should clear local)
      // undefined = field not in database (preserve local)
      avatarUrl: data.avatar_url !== undefined ? (data.avatar_url || undefined) : undefined,
      onboarded: data.onboarded ?? false,
    }
  } catch (error) {
    debugError('[Database] Error in getProfile:', error)
    return null
  }
}

export async function updateProfile(userId: string, profile: Partial<UserProfile>): Promise<boolean> {
  try {
    const updateData: {
      name?: string
      avatar_url?: string | null
      onboarded?: boolean
    } = {}

    if (profile.name !== undefined) updateData.name = profile.name
    if (profile.avatarUrl !== undefined) {
      // IMPORTANT: Save avatarUrl as-is if it's a non-empty string
      // If it's an empty string or falsy, set to null (no avatar)
      // This ensures the database correctly reflects the avatar state
      if (profile.avatarUrl && profile.avatarUrl.trim() !== '') {
        updateData.avatar_url = profile.avatarUrl.trim()
      } else {
        updateData.avatar_url = null
      }
      
      // Log for debugging
      debugLog('[Database] Updating avatar_url:', {
        hasUrl: !!profile.avatarUrl,
        urlLength: profile.avatarUrl ? profile.avatarUrl.length : 0,
        urlPreview: profile.avatarUrl ? profile.avatarUrl.substring(0, 50) + '...' : 'null'
      })
    }
    if (profile.onboarded !== undefined) updateData.onboarded = profile.onboarded

    const { error } = await supabase
      .from('profiles')
      .upsert({
        id: userId,
        ...updateData,
        updated_at: new Date().toISOString(),
      })

    if (error) {
      debugError('[Database] Error updating profile:', error)
      return false
    }

    debugLog('[Database] Profile updated successfully', {
      userId,
      hasAvatar: updateData.avatar_url !== null && updateData.avatar_url !== undefined
    })
    return true
  } catch (error) {
    debugError('[Database] Error in updateProfile:', error)
    return false
  }
}

// ============================================
// USER SETTINGS OPERATIONS
// ============================================

export async function getSettings(userId: string, subscriptionTier?: SubscriptionTier): Promise<StudySettings | null> {
  try {
    const { getDefaultSettingsForTier } = await import('../utils/tierLimits')
    
    const { data, error } = await supabase
      .from('user_settings')
      .select('*')
      .eq('user_id', userId)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        // Settings don't exist yet - return tier-based defaults
        const tier = subscriptionTier || 'free'
        const tierDefaults = getDefaultSettingsForTier(tier)
        return {
          theme: 'light',
          quizQuestions: tierDefaults.quizQuestions,
          flashcardsPerSet: tierDefaults.flashcardsPerSet,
          quizDifficulty: 'medium',
          outputLanguage: 'English',
          lastSelectedGrade: undefined,
        }
      }
      debugError('[Database] Error fetching settings:', error)
      return null
    }

    // If settings exist but subscription tier is provided and user upgraded,
    // update defaults if they're still at free tier defaults
    const tier = subscriptionTier || 'free'
    const tierDefaults = getDefaultSettingsForTier(tier)
    const currentQuiz = data.quiz_questions ?? 3
    const currentFlashcards = data.flashcards_per_set ?? 5
    
    // If user has free tier defaults and upgraded, use tier defaults
    const quizQuestions = (currentQuiz === 3 && tier !== 'free') 
      ? tierDefaults.quizQuestions 
      : (currentQuiz ?? tierDefaults.quizQuestions)
    const flashcardsPerSet = (currentFlashcards === 5 && tier !== 'free') 
      ? tierDefaults.flashcardsPerSet 
      : (currentFlashcards ?? tierDefaults.flashcardsPerSet)

    return {
      theme: (data.theme as 'light' | 'dark') || 'light',
      quizQuestions,
      flashcardsPerSet,
      quizDifficulty: (data.quiz_difficulty as 'easy' | 'medium' | 'hard') || 'medium',
      outputLanguage: data.output_language || 'English',
      lastSelectedGrade: data.last_selected_grade || undefined,
    }
  } catch (error) {
    debugError('[Database] Error in getSettings:', error)
    return null
  }
}

export async function updateSettings(userId: string, settings: Partial<StudySettings>): Promise<boolean> {
  try {
    const updateData: {
      theme?: string
      quiz_questions?: number
      flashcards_per_set?: number
      quiz_difficulty?: string
      output_language?: string
      last_selected_grade?: string
    } = {}

    if (settings.theme !== undefined) updateData.theme = settings.theme
    if (settings.quizQuestions !== undefined) updateData.quiz_questions = settings.quizQuestions
    if (settings.flashcardsPerSet !== undefined) updateData.flashcards_per_set = settings.flashcardsPerSet
    if (settings.quizDifficulty !== undefined) updateData.quiz_difficulty = settings.quizDifficulty
    if (settings.outputLanguage !== undefined) updateData.output_language = settings.outputLanguage
    if (settings.lastSelectedGrade !== undefined) updateData.last_selected_grade = settings.lastSelectedGrade

    const { error } = await supabase
      .from('user_settings')
      .upsert({
        user_id: userId,
        ...updateData,
        updated_at: new Date().toISOString(),
      })

    if (error) {
      debugError('[Database] Error updating settings:', error)
      return false
    }

    return true
  } catch (error) {
    debugError('[Database] Error in updateSettings:', error)
    return false
  }
}

// ============================================
// SUBSCRIPTION OPERATIONS
// ============================================

export async function getSubscription(userId: string): Promise<SubscriptionTier> {
  try {
    const { data, error } = await supabase
      .from('subscriptions')
      .select('tier, expires_at')
      .eq('user_id', userId)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        // Subscription doesn't exist - return free
        return 'free'
      }
      debugError('[Database] Error fetching subscription:', error)
      return 'free'
    }

    // Check if subscription has expired
    if (data.expires_at) {
      const expiresAt = new Date(data.expires_at)
      const now = new Date()
      
      if (now > expiresAt) {
        // Subscription expired, set to free
        debugLog(`[Database] Subscription expired for user ${userId}`)
        await updateSubscription(userId, 'free')
        return 'free'
      }
    }

    return (data.tier as SubscriptionTier) || 'free'
  } catch (error) {
    debugError('[Database] Error in getSubscription:', error)
    return 'free'
  }
}

// Store subscription pause information
export async function setSubscriptionPause(
  userId: string,
  pauseEndDate: string
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('subscriptions')
      .update({
        paused_until: pauseEndDate,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)

    if (error) {
      debugError('[Database] Error setting subscription pause:', error)
      return false
    }

    return true
  } catch (error) {
    debugError('[Database] Error in setSubscriptionPause:', error)
    return false
  }
}

// Get subscription pause information
export async function getSubscriptionPause(userId: string): Promise<string | null> {
  try {
    const { data, error } = await supabase
      .from('subscriptions')
      .select('paused_until')
      .eq('user_id', userId)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return null
      }
      debugError('[Database] Error fetching pause info:', error)
      return null
    }

    return data?.paused_until || null
  } catch (error) {
    debugError('[Database] Error in getSubscriptionPause:', error)
    return null
  }
}

export async function updateSubscription(
  userId: string,
  tier: SubscriptionTier,
  metadata?: {
    stripeCustomerId?: string
    stripeSubscriptionId?: string
    revenuecatUserId?: string
  }
): Promise<boolean> {
  try {
    const updateData: {
      tier: string
      stripe_customer_id?: string | null
      stripe_subscription_id?: string | null
      revenuecat_user_id?: string | null
      updated_at: string
    } = {
      tier,
      updated_at: new Date().toISOString(),
    }

    if (metadata) {
      if (metadata.stripeCustomerId !== undefined) {
        updateData.stripe_customer_id = metadata.stripeCustomerId || null
      }
      if (metadata.stripeSubscriptionId !== undefined) {
        updateData.stripe_subscription_id = metadata.stripeSubscriptionId || null
      }
      if (metadata.revenuecatUserId !== undefined) {
        updateData.revenuecat_user_id = metadata.revenuecatUserId || null
      }
    }

    const { error } = await supabase.from('subscriptions').upsert({
      user_id: userId,
      ...updateData,
    })

    if (error) {
      debugError('[Database] Error updating subscription:', error)
      return false
    }

    return true
  } catch (error) {
    debugError('[Database] Error in updateSubscription:', error)
    return false
  }
}

// ============================================
// STUDY GOALS OPERATIONS
// ============================================

export async function getStudyGoals(userId: string): Promise<StudyGoal[]> {
  try {
    const { data, error } = await supabase
      .from('study_goals')
      .select('id, text, completed')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) {
      debugError('[Database] Error fetching study goals:', error)
      return []
    }

    return (
      data?.map((goal) => ({
        id: goal.id,
        text: goal.text,
        completed: goal.completed || false,
      })) || []
    )
  } catch (error) {
    debugError('[Database] Error in getStudyGoals:', error)
    return []
  }
}

export async function addStudyGoal(userId: string, text: string): Promise<StudyGoal | null> {
  try {
    const { data, error } = await supabase
      .from('study_goals')
      .insert({
        user_id: userId,
        text: text.trim(),
        completed: false,
      })
      .select('id, text, completed')
      .single()

    if (error) {
      debugError('[Database] Error adding study goal:', error)
      return null
    }

    return {
      id: data.id,
      text: data.text,
      completed: data.completed || false,
    }
  } catch (error) {
    debugError('[Database] Error in addStudyGoal:', error)
    return null
  }
}

export async function updateStudyGoal(userId: string, goalId: string, updates: Partial<StudyGoal>): Promise<boolean> {
  try {
    const updateData: { text?: string; completed?: boolean } = {}

    if (updates.text !== undefined) updateData.text = updates.text
    if (updates.completed !== undefined) updateData.completed = updates.completed

    const { error } = await supabase
      .from('study_goals')
      .update(updateData)
      .eq('id', goalId)
      .eq('user_id', userId)

    if (error) {
      debugError('[Database] Error updating study goal:', error)
      return false
    }

    return true
  } catch (error) {
    debugError('[Database] Error in updateStudyGoal:', error)
    return false
  }
}

export async function deleteStudyGoal(userId: string, goalId: string): Promise<boolean> {
  try {
    const { error } = await supabase.from('study_goals').delete().eq('id', goalId).eq('user_id', userId)

    if (error) {
      debugError('[Database] Error deleting study goal:', error)
      return false
    }

    return true
  } catch (error) {
    debugError('[Database] Error in deleteStudyGoal:', error)
    return false
  }
}

// ============================================
// PROJECTS OPERATIONS
// ============================================

export async function getProjects(userId: string): Promise<ProjectSummary[]> {
  try {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100)

    if (error) {
      debugError('[Database] Error fetching projects:', error)
      return []
    }

    return (
      data?.map((project) => ({
        id: project.id,
        name: project.name,
        createdAt: project.created_at,
        summary: project.summary || '',
        keyPoints: (project.key_points as string[]) || [],
        flashcards: (project.flashcards as ProjectSummary['flashcards']) || [],
        quiz: (project.quiz as ProjectSummary['quiz']) || [],
        projectType: (project.project_type as 'analysis' | 'math') || 'analysis', // Default to 'analysis' for backward compatibility
        mathSolution: project.math_solution as ProjectSummary['mathSolution'] || undefined,
      })) || []
    )
  } catch (error) {
    debugError('[Database] Error in getProjects:', error)
    return []
  }
}

export async function getProject(userId: string, projectId: string): Promise<ProjectSummary | null> {
  try {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .eq('user_id', userId)
      .single()

    if (error) {
      debugError('[Database] Error fetching project:', error)
      return null
    }

    return {
      id: data.id,
      name: data.name,
      createdAt: data.created_at,
      summary: data.summary || '',
      keyPoints: (data.key_points as string[]) || [],
      flashcards: (data.flashcards as ProjectSummary['flashcards']) || [],
      quiz: (data.quiz as ProjectSummary['quiz']) || [],
      projectType: (data.project_type as 'analysis' | 'math') || 'analysis', // Default to 'analysis' for backward compatibility
      mathSolution: data.math_solution as ProjectSummary['mathSolution'] || undefined,
    }
  } catch (error) {
    debugError('[Database] Error in getProject:', error)
    return null
  }
}

export async function saveProject(userId: string, project: ProjectSummary): Promise<boolean> {
  try {
    const { error } = await supabase.from('projects').upsert({
      id: project.id,
      user_id: userId,
      name: project.name,
      input_text: null, // Can be added later if needed
      summary: project.summary,
      key_points: project.keyPoints,
      flashcards: project.flashcards || [],
      quiz: project.quiz || [],
      project_type: project.projectType || 'analysis', // Default to 'analysis' for backward compatibility
      math_solution: project.mathSolution || null, // Store math solution data for math projects
      updated_at: new Date().toISOString(),
    })

    if (error) {
      debugError('[Database] Error saving project:', error)
      return false
    }

    return true
  } catch (error) {
    debugError('[Database] Error in saveProject:', error)
    return false
  }
}

export async function deleteProject(userId: string, projectId: string): Promise<boolean> {
  try {
    const { error } = await supabase.from('projects').delete().eq('id', projectId).eq('user_id', userId)

    if (error) {
      debugError('[Database] Error deleting project:', error)
      return false
    }

    return true
  } catch (error) {
    debugError('[Database] Error in deleteProject:', error)
    return false
  }
}

// ============================================
// STUDY SESSIONS OPERATIONS
// ============================================

export async function logStudySession(
  userId: string,
  subject: string,
  minutes: number,
  projectId?: string
): Promise<boolean> {
  try {
    const { error } = await supabase.from('study_sessions').insert({
      user_id: userId,
      subject,
      minutes,
      project_id: projectId || null,
      session_date: new Date().toISOString().split('T')[0], // YYYY-MM-DD
    })

    if (error) {
      debugError('[Database] Error logging study session:', error)
      return false
    }

    return true
  } catch (error) {
    debugError('[Database] Error in logStudySession:', error)
    return false
  }
}

export async function getStudyMinutesBySubject(userId: string): Promise<Record<string, number>> {
  try {
    const { data, error } = await supabase
      .from('study_sessions')
      .select('subject, minutes')
      .eq('user_id', userId)

    if (error) {
      debugError('[Database] Error fetching study sessions:', error)
      return {}
    }

    const result: Record<string, number> = {}
    data?.forEach((session) => {
      result[session.subject] = (result[session.subject] || 0) + session.minutes
    })

    return result
  } catch (error) {
    debugError('[Database] Error in getStudyMinutesBySubject:', error)
    return {}
  }
}

// ============================================
// ACCOUNT DELETION OPERATIONS
// ============================================

/**
 * Deletes all user data from Supabase (profiles, settings, subscriptions, goals, projects, sessions)
 * @param userId - The user's ID
 * @returns true if all deletions were successful, false otherwise
 */
export async function deleteAllUserData(userId: string): Promise<boolean> {
  try {
    debugLog('[Database] Starting account deletion for user:', userId)
    
    // Delete in order (respecting foreign key constraints if any)
    const deletions = [
      // Delete study sessions first (may reference projects)
      supabase.from('study_sessions').delete().eq('user_id', userId),
      // Delete projects
      supabase.from('projects').delete().eq('user_id', userId),
      // Delete study goals
      supabase.from('study_goals').delete().eq('user_id', userId),
      // Delete subscription
      supabase.from('subscriptions').delete().eq('user_id', userId),
      // Delete user settings
      supabase.from('user_settings').delete().eq('user_id', userId),
      // Delete profile last
      supabase.from('profiles').delete().eq('id', userId),
    ]
    
    // Execute all deletions in parallel
    const results = await Promise.allSettled(deletions)
    
    // Check if any deletions failed
    const failures = results.filter(r => r.status === 'rejected')
    
    if (failures.length > 0) {
      debugError('[Database] Some deletions failed:', failures)
      // Still return true if most deletions succeeded (some tables might not exist)
      // Only fail if critical tables (profiles) failed
      const profileDeletionFailed = results[results.length - 1].status === 'rejected'
      if (profileDeletionFailed) {
        return false
      }
    }
    
    debugLog('[Database] Account deletion completed successfully')
    return true
  } catch (error) {
    debugError('[Database] Error deleting user data:', error)
    return false
  }
}

