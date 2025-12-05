import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAppState } from '../context/AppState'
import type { QuizQuestion } from '../context/AppState'
import { useStudyTimeTracker } from '../hooks/useStudyTimeTracker'
import '../styles/quiz.css'

type QuizState = {
  currentIndex: number
  selectedOptionId: string | null
  score: number
  finished: boolean
  answers: Record<string, string>
}

export default function QuizPage() {
  // Track study time automatically
  useStudyTimeTracker()
  
  const navigate = useNavigate()
  const location = useLocation()
  const routeState = (location.state as { quiz?: QuizQuestion[]; projectName?: string; summary?: string } | null) || null
  const { projects, activeProjectId, setActiveProject } = useAppState()

  const [quizState, setQuizState] = useState<QuizState>({
    currentIndex: 0,
    selectedOptionId: null,
    score: 0,
    finished: false,
    answers: {},
  })

  const [showExplanation, setShowExplanation] = useState(false)
  const [lastAnswerCorrect, setLastAnswerCorrect] = useState<boolean | null>(null)

  const activeProject = useMemo(() => {
    if (routeState?.quiz) return null
    const current = activeProjectId ? projects.find((project) => project.id === activeProjectId) : null
    return current || projects[0] || null
  }, [projects, activeProjectId, routeState?.quiz])

  useEffect(() => {
    if (routeState?.quiz) return
    if (activeProject && activeProjectId !== activeProject.id) {
      setActiveProject(activeProject.id)
    }
  }, [activeProject, activeProjectId, setActiveProject, routeState?.quiz])

  useEffect(() => {
    setQuizState({ currentIndex: 0, selectedOptionId: null, score: 0, finished: false, answers: {} })
    setShowExplanation(false)
    setLastAnswerCorrect(null)
  }, [routeState?.quiz, activeProject?.id])

  const quiz = routeState?.quiz ?? (activeProject?.quiz || [])
  const currentQuestion: QuizQuestion | undefined = quiz[quizState.currentIndex]
  const displayName = routeState?.projectName ?? activeProject?.name

  // Check if we have quiz data first - if yes, show the quiz
  // Only show placeholder if we don't have quiz data
  if (!quiz.length) {
    // No quiz data available
    return (
      <div className="quiz-page empty">
        <h1><span className="subtitle-badge">Quiz Center</span></h1>
        <p>
          {routeState?.quiz 
            ? 'No quiz questions available.' 
            : 'Analyze and save a project with quiz questions, then return here to practice.'}
        </p>
        <button type="button" className="primary" onClick={() => navigate('/analysis')}>
          Go to Analysis
        </button>
      </div>
    )
  }
  
  // If we reach here, we have quiz data, so show the quiz
  // Note: activeProject may be null if quiz comes from routeState, which is fine

  function handleSelect(optionId: string) {
    if (!currentQuestion || quizState.finished) return
    setQuizState((prev) => ({ ...prev, selectedOptionId: optionId }))
    setShowExplanation(false)
    setLastAnswerCorrect(null)
  }

  function handleSubmitAnswer() {
    if (!currentQuestion || !quizState.selectedOptionId) return

    const isCorrect = quizState.selectedOptionId === currentQuestion.correctOptionId
    const nextScore = isCorrect ? quizState.score + 1 : quizState.score

    setQuizState((prev) => ({
      ...prev,
      score: nextScore,
      answers: { ...prev.answers, [currentQuestion.id]: prev.selectedOptionId! },
    }))
    setShowExplanation(true)
    setLastAnswerCorrect(isCorrect)
  }

  function handleNext() {
    if (quizState.currentIndex + 1 >= quiz.length) {
      setQuizState((prev) => ({ ...prev, finished: true }))
      return
    }

    setQuizState((prev) => ({
      ...prev,
      currentIndex: prev.currentIndex + 1,
      selectedOptionId: prev.answers[quiz[prev.currentIndex + 1].id] ?? null,
    }))
    setShowExplanation(false)
    setLastAnswerCorrect(null)
  }

  function handleRestart() {
    setQuizState({ currentIndex: 0, selectedOptionId: null, score: 0, finished: false, answers: {} })
    setShowExplanation(false)
    setLastAnswerCorrect(null)
  }

  const totalQuestions = quiz.length
  const scoreRatio = totalQuestions ? quizState.score / totalQuestions : 0
  let suggestion = 'Keep practicing with flashcards and revisit the summary to strengthen your understanding.'
  if (scoreRatio === 1) {
    suggestion = 'Perfect! Challenge yourself with a harder difficulty or move on to the next topic.'
  } else if (scoreRatio >= 0.7) {
    suggestion = 'Great work! Review the questions you missed and try another quiz soon.'
  }

  return (
    <div className="quiz-page">
      <header className="quiz-header">
        <div>
          <h1><span className="subtitle-badge">Quiz Center</span></h1>
          {displayName ? (
            <p>Project: <strong>{displayName}</strong></p>
          ) : null}
        </div>
        <button type="button" className="ghost" onClick={() => navigate('/history')}>
          Switch Project
        </button>
      </header>

      <section className="quiz-card">
        {quizState.finished ? (
          <div className="results">
            <h2><span className="subtitle-badge">Results</span></h2>
            <p>
              You scored <strong>{quizState.score}</strong> out of <strong>{totalQuestions}</strong>
            </p>
            <p className="results-suggestion">{suggestion}</p>
            <button type="button" className="primary" onClick={handleRestart}>
              Retry Quiz
            </button>
          </div>
        ) : currentQuestion ? (
          <>
            <div className="question-header">
              <span className="badge">
                Question {quizState.currentIndex + 1} / {quiz.length}
              </span>
              <h2>{currentQuestion.question}</h2>
            </div>
            <div className="options">
              {currentQuestion.options.map((option) => {
                const isSelected = quizState.selectedOptionId === option.id
                const wasAnswered = Boolean(quizState.answers[currentQuestion.id])
                const isCorrectOption = option.id === currentQuestion.correctOptionId
                const statusClass = wasAnswered
                  ? isCorrectOption
                    ? 'correct'
                    : quizState.answers[currentQuestion.id] === option.id
                      ? 'incorrect'
                      : ''
                  : isSelected && showExplanation
                    ? isCorrectOption
                      ? 'correct'
                      : 'incorrect'
                    : isSelected
                      ? 'selected'
                      : ''

                return (
                  <button
                    key={option.id}
                    type="button"
                    className={`option ${statusClass}`.trim()}
                    onClick={() => handleSelect(option.id)}
                    disabled={showExplanation}
                  >
                    <span className="label">{option.label}</span>
                    <span>{option.text}</span>
                  </button>
                )
              })}
            </div>

            {showExplanation ? (
              <div className="explanation">
                {lastAnswerCorrect ? (
                  <p>Nice work! You got it right.</p>
                ) : (
                  <>
                    <p>
                      Correct answer:{' '}
                      <strong>
                        {currentQuestion.options.find((option) => option.id === currentQuestion.correctOptionId)?.label}
                      </strong>
                    </p>
                    <p>{currentQuestion.explanation}</p>
                    {currentQuestion.source ? <small>Source: {currentQuestion.source}</small> : null}
                  </>
                )}
              </div>
            ) : null}

            <div className="quiz-controls">
              <button type="button" className="secondary" onClick={handleRestart}>
                Restart
              </button>
              {!showExplanation ? (
                <button
                  type="button"
                  className="primary"
                  onClick={handleSubmitAnswer}
                  disabled={!quizState.selectedOptionId}
                >
                  Check Answer
                </button>
              ) : (
                <button type="button" className="primary" onClick={handleNext}>
                  {quizState.currentIndex + 1 >= quiz.length ? 'Finish' : 'Next Question'}
                </button>
              )}
            </div>
          </>
        ) : null}
      </section>
    </div>
  )
}
