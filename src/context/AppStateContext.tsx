import { createContext, useContext, useEffect, useMemo, useState } from 'react'

export type StudyTheme = 'light' | 'dark'
export type QuizDifficulty = 'Easy' | 'Medium' | 'Hard'

export interface StudySettings {
  theme: StudyTheme
  quizQuestions: number
  flashcards: number
  quizDifficulty: QuizDifficulty
  outputLanguage: string
}

export interface StudyGoal {
  id: string
  title: string
  completed: boolean
}

export interface StudyProject {
  id: string
  name: string
  summary: string
  updatedAt: string
}

export interface StudyPlanItem {
  icon: string
  task: string
  day: string
}

export interface AppState {
  displayName: string
  email: string
  avatarUrl?: string
  plan: 'free' | 'pro_monthly' | 'pro_annual'
  goals: StudyGoal[]
  settings: StudySettings
  projectHistory: StudyProject[]
  recentPlan: StudyPlanItem[]
}

interface AppStateContextValue extends AppState {
  updateSettings: (settings: Partial<StudySettings>) => void
  toggleTheme: () => void
  updatePlan: (plan: AppState['plan']) => void
  addGoal: (title: string) => void
  toggleGoal: (id: string) => void
  removeGoal: (id: string) => void
  addProject: (project: StudyProject) => void
  clearRecentPlan: () => void
  setRecentPlan: (plan: StudyPlanItem[]) => void
}

const defaultSettings: StudySettings = {
  theme: 'light',
  quizQuestions: 3,
  flashcards: 5,
  quizDifficulty: 'Medium',
  outputLanguage: 'English',
}

const defaultState: AppState = {
  displayName: 'ClarifyIt Student',
  email: 'student@example.com',
  avatarUrl: undefined,
  plan: 'free',
  goals: [],
  settings: defaultSettings,
  projectHistory: [],
  recentPlan: [],
}

const STORAGE_KEY = 'clarifyit-app-state'

const AppStateContext = createContext<AppStateContextValue | undefined>(undefined)

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return defaultState
      const parsed = JSON.parse(raw) as AppState
      return {
        ...defaultState,
        ...parsed,
        settings: { ...defaultSettings, ...parsed.settings },
      }
    } catch (error) {
      console.error('[AppState] failed to load persisted state', error)
      return defaultState
    }
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  const value = useMemo<AppStateContextValue>(
    () => ({
      ...state,
      updateSettings: (settings) =>
        setState((prev) => ({
          ...prev,
          settings: { ...prev.settings, ...settings },
        })),
      toggleTheme: () =>
        setState((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            theme: prev.settings.theme === 'light' ? 'dark' : 'light',
          },
        })),
      updatePlan: (plan) =>
        setState((prev) => ({
          ...prev,
          plan,
        })),
      addGoal: (title) =>
        setState((prev) => ({
          ...prev,
          goals: [
            ...prev.goals,
            { id: crypto.randomUUID(), title, completed: false },
          ],
        })),
      toggleGoal: (id) =>
        setState((prev) => ({
          ...prev,
          goals: prev.goals.map((goal) =>
            goal.id === id ? { ...goal, completed: !goal.completed } : goal
          ),
        })),
      removeGoal: (id) =>
        setState((prev) => ({
          ...prev,
          goals: prev.goals.filter((goal) => goal.id !== id),
        })),
      addProject: (project) =>
        setState((prev) => {
          const updated = [project, ...prev.projectHistory]
          return {
            ...prev,
            projectHistory: updated.slice(0, 20),
          }
        }),
      clearRecentPlan: () =>
        setState((prev) => ({
          ...prev,
          recentPlan: [],
        })),
      setRecentPlan: (recentPlan) =>
        setState((prev) => ({
          ...prev,
          recentPlan,
        })),
    }),
    [state]
  )

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
}

export function useAppState() {
  const ctx = useContext(AppStateContext)
  if (!ctx) {
    throw new Error('useAppState must be used within AppStateProvider')
  }
  return ctx
}
