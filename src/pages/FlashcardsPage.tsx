import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAppState } from '../context/AppState'
import type { Flashcard } from '../context/AppState'
import { useStudyTimeTracker } from '../hooks/useStudyTimeTracker'
import '../styles/flashcards.css'

export default function FlashcardsPage() {
  // Track study time automatically
  useStudyTimeTracker()
  
  const navigate = useNavigate()
  const location = useLocation()
  const routeState = (location.state as { flashcards?: Flashcard[]; projectName?: string; summary?: string } | null) || null
  const { projects, activeProjectId, setActiveProject } = useAppState()

  const [flipped, setFlipped] = useState(false)
  const [index, setIndex] = useState(0)

  const activeProject = useMemo(() => {
    if (routeState?.flashcards) return null
    const current = activeProjectId ? projects.find((project) => project.id === activeProjectId) : null
    return current || projects[0] || null
  }, [projects, activeProjectId, routeState?.flashcards])

  useEffect(() => {
    if (routeState?.flashcards) return
    if (activeProject && activeProjectId !== activeProject.id) {
      setActiveProject(activeProject.id)
    }
  }, [activeProject, activeProjectId, setActiveProject, routeState?.flashcards])

  useEffect(() => {
    setIndex(0)
    setFlipped(false)
  }, [routeState?.flashcards, activeProject?.id])

  const flashcards = routeState?.flashcards ?? (activeProject?.flashcards || [])
  const displayName = routeState?.projectName ?? activeProject?.name

  function goTo(cardIndex: number) {
    if (!flashcards.length) return
    const safeIndex = (cardIndex + flashcards.length) % flashcards.length
    setIndex(safeIndex)
    setFlipped(false)
  }

  if (!flashcards.length) {
    return (
      <div className="flashcards-page empty">
        <h1><span className="subtitle-badge">Flashcards</span></h1>
        <p>No flashcards found. Generate a set from your analysis to study here.</p>
        <button type="button" className="primary" onClick={() => navigate('/analysis')}>
          Go to Analysis
        </button>
      </div>
    )
  }

  const currentCard = flashcards[index]

  return (
    <div className="flashcards-page">
      <header className="flashcards-header">
        <div>
          <h1><span className="subtitle-badge">Flashcards</span></h1>
          {displayName ? <p>Project: <strong>{displayName}</strong></p> : null}
        </div>
        <button type="button" className="ghost" onClick={() => navigate('/history')}>
          Switch Project
        </button>
      </header>

      <section className="flashcard-view">
        <div className={`card ${flipped ? 'flipped' : ''}`} onClick={() => setFlipped((prev) => !prev)} role="button">
          <div className="card-face front">
            <span className="label">Question</span>
            <p>{currentCard?.front}</p>
          </div>
          <div className="card-face back">
            <span className="label">Answer</span>
            <p>{currentCard?.back}</p>
            {currentCard?.source ? <small>Source: {currentCard.source}</small> : null}
          </div>
        </div>
        <p className="hint">Tap the card to flip.</p>
      </section>

      <footer className="flashcard-controls">
        <button type="button" onClick={() => goTo(index - 1)}>
          <span className="material-symbols-outlined">chevron_left</span>
          Previous
        </button>
        <span className="counter">
          {index + 1}/{flashcards.length}
        </span>
        <button type="button" onClick={() => goTo(index + 1)}>
          Next
          <span className="material-symbols-outlined">chevron_right</span>
        </button>
      </footer>
    </div>
  )
}
