import { createContext, useContext, useEffect, useMemo, useState, useRef } from 'react'
import type { ReactNode } from 'react'
import { v4 as uuid } from 'uuid'
import { supabase } from '../lib/supabase'
import * as db from '../services/database.service'
import { debugWarn, debugError } from '../utils/debug'

export type Flashcard = {
  id: string
  front: string
  back: string
  source?: string
}

export type QuizOption = {
  id: string
  label: string
  text: string
}

export type QuizQuestion = {
  id: string
  question: string
  options: QuizOption[]
  correctOptionId: string
  explanation: string
  source?: string
}

export type UserProfile = {
  name: string
  avatarUrl?: string
  onboarded: boolean
}

export type StudyGoal = {
  id: string
  text: string
  completed: boolean
}

export type StudyPlanItem = {
  id: string
  icon: string
  task: string
  day: string
}

export type ProjectSummary = {
  id: string
  name: string
  createdAt: string
  summary: string
  keyPoints: string[]
  flashcards?: Flashcard[]
  quiz?: QuizQuestion[]
  projectType?: 'analysis' | 'math' // Defaults to 'analysis' for backward compatibility
  mathSolution?: CurrentMathSolution['result'] // Math solution data for math projects
}

export type QuizDifficulty = 'easy' | 'medium' | 'hard'

export type StudySettings = {
  theme: 'light' | 'dark'
  quizQuestions: number
  flashcardsPerSet: number
  quizDifficulty: QuizDifficulty
  outputLanguage: string
  lastSelectedGrade?: string // Last selected grade in math practice
}

export type SubscriptionTier = 'free' | 'pro_monthly' | 'pro_annual' | 'premium_monthly' | 'premium_annual'

export type CurrentAnalysis = {
  inputText: string
  attachments: Array<{ id: string; name: string; mimeType: string; size: number }>
  summary: string
  keyPoints: string[]
  flashcards: Flashcard[]
  quiz: QuizQuestion[]
  projectName: string
  suggestedProjectName: string
}

export type CurrentMathSolution = {
  input: string
  attachments: Array<{ id: string; name: string; mimeType: string; size: number }>
  result: {
    recognizedProblem: string
    finalAnswer: string
    visualExplanation?: string // SVG XML string for geometry/graph diagrams
    solutionSteps: Array<{ 
      stepTitle: string
      calculation?: string
      explanation: string
    }>
    keyConcepts: string[]
    practiceProblems: Array<{ problem: string; answer: string }>
  } | null
}

export interface AppState {
  profile: UserProfile
  settings: StudySettings
  subscription: SubscriptionTier
  studyGoals: StudyGoal[]
  studyPlan: StudyPlanItem[]
  projects: ProjectSummary[]
  activeProjectId: string | null
  studyMinutesBySubject: Record<string, number>
  currentAnalysis: CurrentAnalysis | null
  currentMathSolution: CurrentMathSolution | null
  addGoal: (text: string) => Promise<void>
  toggleGoal: (id: string) => Promise<void>
  removeGoal: (id: string) => Promise<void>
  setSettings: (settings: Partial<StudySettings>) => Promise<void>
  setTheme: (theme: 'light' | 'dark') => void
  setSubscription: (tier: SubscriptionTier) => Promise<void>
  setStudyPlan: (plan: StudyPlanItem[]) => void
  setProfile: (profile: Partial<UserProfile>) => Promise<void>
  addProject: (project: ProjectSummary) => Promise<void>
  updateProject: (id: string, data: Partial<ProjectSummary>) => Promise<void>
  removeProject: (id: string) => Promise<void>
  setActiveProject: (id: string | null) => void
  logStudySession: (subject: string, minutes: number, projectId?: string) => Promise<void>
  setCurrentAnalysis: (analysis: CurrentAnalysis | null) => void
  setCurrentMathSolution: (solution: CurrentMathSolution | null) => void
  clearCurrentAnalysis: () => void
  clearCurrentMathSolution: () => void
}

const defaultSettings: StudySettings = {
  theme: 'light',
  quizQuestions: 3,
  flashcardsPerSet: 5,
  quizDifficulty: 'medium',
  outputLanguage: 'English',
}

const AppStateContext = createContext<AppState | undefined>(undefined)

const STORAGE_KEY = 'clarifyit-app-state'

type PersistedState = {
  profile: UserProfile
  settings: StudySettings
  subscription: SubscriptionTier
  studyGoals: StudyGoal[]
  projects: ProjectSummary[]
  activeProjectId: string | null
  studyMinutesBySubject: Record<string, number>
  currentAnalysis: CurrentAnalysis | null
  currentMathSolution: CurrentMathSolution | null
}

const defaultPersistedState: PersistedState = {
  profile: {
    name: 'ClarifyIt Learner',
    avatarUrl: undefined,
    onboarded: false,
  },
  settings: defaultSettings,
  subscription: 'free',
  studyGoals: [
    { id: uuid(), text: 'Review biology notes', completed: false },
    { id: uuid(), text: 'Practice calculus problems', completed: false },
  ],
  projects: [],
  activeProjectId: null,
  studyMinutesBySubject: {
    Biology: 45,
    Calculus: 60,
    History: 30,
  },
  currentAnalysis: null,
  currentMathSolution: null,
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultPersistedState
    const parsed = JSON.parse(raw) as PersistedState
    return {
      ...defaultPersistedState,
      ...parsed,
      profile: { ...defaultPersistedState.profile, ...parsed.profile },
      settings: { ...defaultSettings, ...parsed.settings },
    }
  } catch (error) {
    debugWarn('[AppState] Failed to load persisted state', error)
    return defaultPersistedState
  }
}

function persistState(state: PersistedState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch (error) {
    debugWarn('[AppState] Failed to persist state', error)
  }
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [persisted, setPersisted] = useState<PersistedState>(() => loadState())
  const [studyPlan, setStudyPlanInternal] = useState<StudyPlanItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isInitialLoadRef = useRef(true)

  // Load data from Supabase when user is authenticated
  useEffect(() => {
    let mounted = true

    async function loadFromSupabase() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (!mounted) return

        if (user) {
          setUserId(user.id)
          setIsLoading(true)

          // Load subscription first, then use it for tier-based settings defaults
          const subscription = await db.getSubscription(user.id)
          
          // Load all other data from Supabase in parallel (settings uses subscription tier)
          const [profile, settings, goals, projects, studyMinutes] = await Promise.all([
            db.getProfile(user.id),
            db.getSettings(user.id, subscription),
            db.getStudyGoals(user.id),
            db.getProjects(user.id),
            db.getStudyMinutesBySubject(user.id),
          ])

          if (!mounted) return

          // Merge Supabase data with defaults
          setPersisted((prev) => ({
            ...prev,
            profile: profile
              ? { 
                  ...prev.profile, 
                  ...profile,
                  // IMPORTANT: Handle avatarUrl merge correctly
                  // - If Supabase has a URL: use it
                  // - If Supabase has null: clear avatar (user removed it)
                  // - If Supabase has undefined: preserve local avatar (field not in DB yet)
                  avatarUrl: profile.avatarUrl !== undefined 
                    ? profile.avatarUrl 
                    : prev.profile.avatarUrl
                }
              : prev.profile,
            settings: settings
              ? { ...prev.settings, ...settings }
              : prev.settings,
            subscription: subscription || prev.subscription,
            studyGoals: goals.length > 0 ? goals : prev.studyGoals,
            projects: projects.length > 0 ? projects : prev.projects,
            studyMinutesBySubject: Object.keys(studyMinutes).length > 0
              ? studyMinutes
              : prev.studyMinutesBySubject,
          }))

          setIsLoading(false)
          isInitialLoadRef.current = false
        } else {
          // No user - use localStorage only
          setUserId(null)
          setIsLoading(false)
          isInitialLoadRef.current = false
        }
      } catch (error) {
        debugError('[AppState] Error loading from Supabase:', error)
        if (mounted) {
          setIsLoading(false)
          isInitialLoadRef.current = false
        }
      }
    }

    loadFromSupabase()

    // Listen for auth state changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        if (session?.user) {
          setUserId(session.user.id)
          loadFromSupabase()
        } else {
          setUserId(null)
        }
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  // Persist to localStorage (as cache/fallback)
  useEffect(() => {
    if (!isInitialLoadRef.current) {
      persistState(persisted)
    }
  }, [persisted])

  // Sync to Supabase when state changes (debounced)
  // NOTE: Avatar URL is saved immediately in setProfile() to ensure persistence
  // Other fields (name, settings, subscription) are debounced to avoid excessive writes
  useEffect(() => {
    if (!userId || isLoading || isInitialLoadRef.current) return

    // Clear previous timeout
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current)
    }

    // Debounce Supabase sync (wait 1 second after last change)
    syncTimeoutRef.current = setTimeout(async () => {
      try {
        // Sync profile (name only - avatar is saved immediately in setProfile)
        await db.updateProfile(userId, { 
          name: persisted.profile.name,
          onboarded: persisted.profile.onboarded
          // avatarUrl is NOT synced here - it's saved immediately in setProfile()
        })

        // Sync settings
        await db.updateSettings(userId, persisted.settings)

        // Sync subscription
        await db.updateSubscription(userId, persisted.subscription)

        // Study goals and projects are synced individually when changed
        // Study sessions are logged individually
      } catch (error) {
        debugError('[AppState] Error syncing to Supabase:', error)
      }
    }, 1000)

    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current)
      }
    }
  }, [userId, persisted.profile.name, persisted.profile.onboarded, persisted.settings, persisted.subscription, isLoading])
  
  // Also persist currentAnalysis and currentMathSolution to sessionStorage for cross-page persistence
  useEffect(() => {
    if (persisted.currentAnalysis) {
      sessionStorage.setItem('clarifyit-current-analysis', JSON.stringify(persisted.currentAnalysis))
    } else {
      sessionStorage.removeItem('clarifyit-current-analysis')
    }
  }, [persisted.currentAnalysis])
  
  useEffect(() => {
    if (persisted.currentMathSolution) {
      sessionStorage.setItem('clarifyit-current-math', JSON.stringify(persisted.currentMathSolution))
    } else {
      sessionStorage.removeItem('clarifyit-current-math')
    }
  }, [persisted.currentMathSolution])

  useEffect(() => {
    if (persisted.settings.theme === 'dark') {
      document.documentElement.classList.add('dark-theme')
    } else {
      document.documentElement.classList.remove('dark-theme')
    }
  }, [persisted.settings.theme])

  const value = useMemo<AppState>(() => ({
    profile: persisted.profile,
    settings: persisted.settings,
    subscription: persisted.subscription,
    studyGoals: persisted.studyGoals,
    studyPlan,
    projects: persisted.projects,
    activeProjectId: persisted.activeProjectId,
    studyMinutesBySubject: persisted.studyMinutesBySubject,
    currentAnalysis: persisted.currentAnalysis,
    currentMathSolution: persisted.currentMathSolution,
    async addGoal(text) {
      const newGoal = { id: uuid(), text: text.trim(), completed: false }
      setPersisted((prev) => ({
        ...prev,
        studyGoals: [...prev.studyGoals, newGoal],
      }))

      // Sync to Supabase
      if (userId) {
        await db.addStudyGoal(userId, newGoal.text)
      }
    },
    async toggleGoal(id) {
      setPersisted((prev) => {
        const updated = prev.studyGoals.map((goal) =>
          goal.id === id ? { ...goal, completed: !goal.completed } : goal,
        )
        const goal = updated.find((g) => g.id === id)
        if (userId && goal) {
          db.updateStudyGoal(userId, id, { completed: goal.completed })
        }
        return { ...prev, studyGoals: updated }
      })
    },
    async removeGoal(id) {
      setPersisted((prev) => ({
        ...prev,
        studyGoals: prev.studyGoals.filter((goal) => goal.id !== id),
      }))

      // Sync to Supabase
      if (userId) {
        await db.deleteStudyGoal(userId, id)
      }
    },
    async setSettings(settings) {
      setPersisted((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...settings },
      }))

      // Sync to Supabase (handled by debounced effect, but also sync immediately for critical settings)
      if (userId) {
        await db.updateSettings(userId, settings)
      }
    },
    setTheme(theme) {
      setPersisted((prev) => ({
        ...prev,
        settings: { ...prev.settings, theme },
      }))
    },
    async setSubscription(tier) {
      setPersisted((prev) => ({
        ...prev,
        subscription: tier,
      }))

      // Sync to Supabase
      if (userId) {
        await db.updateSubscription(userId, tier)
      }
    },
    setStudyPlan(plan) {
      setStudyPlanInternal(plan)
    },
    async setProfile(profile) {
      setPersisted((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...profile },
      }))

      // Sync to Supabase
      if (userId) {
        await db.updateProfile(userId, profile)
      }
    },
    async addProject(project) {
      setPersisted((prev) => ({
        ...prev,
        projects: [project, ...prev.projects].slice(0, 50),
        activeProjectId: project.id,
      }))

      // Sync to Supabase
      if (userId) {
        await db.saveProject(userId, project)
      }
    },
    async updateProject(id, data) {
      setPersisted((prev) => {
        const updated = prev.projects.map((project) =>
          project.id === id ? { ...project, ...data } : project,
        )
        const project = updated.find((p) => p.id === id)
        if (userId && project) {
          db.saveProject(userId, project)
        }
        return { ...prev, projects: updated }
      })
    },
    async removeProject(id) {
      setPersisted((prev) => ({
        ...prev,
        projects: prev.projects.filter((project) => project.id !== id),
        activeProjectId: prev.activeProjectId === id ? null : prev.activeProjectId,
      }))

      // Sync to Supabase
      if (userId) {
        await db.deleteProject(userId, id)
      }
    },
    setActiveProject(id) {
      setPersisted((prev) => ({
        ...prev,
        activeProjectId: id,
      }))
    },
    async logStudySession(subject, minutes, projectId?: string) {
      if (!minutes || minutes <= 0) return
      setPersisted((prev) => ({
        ...prev,
        studyMinutesBySubject: {
          ...prev.studyMinutesBySubject,
          [subject]: (prev.studyMinutesBySubject[subject] || 0) + minutes,
        },
      }))

      // Sync to Supabase
      if (userId) {
        await db.logStudySession(userId, subject, minutes, projectId)
      }
    },
    setCurrentAnalysis(analysis) {
      setPersisted((prev) => ({
        ...prev,
        currentAnalysis: analysis,
      }))
    },
    setCurrentMathSolution(solution) {
      setPersisted((prev) => ({
        ...prev,
        currentMathSolution: solution,
      }))
    },
    clearCurrentAnalysis() {
      setPersisted((prev) => ({
        ...prev,
        currentAnalysis: null,
      }))
    },
    clearCurrentMathSolution() {
      setPersisted((prev) => ({
        ...prev,
        currentMathSolution: null,
      }))
    },
  }), [persisted, studyPlan])

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
}

export function useAppState(): AppState {
  const ctx = useContext(AppStateContext)
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider')
  return ctx
}
