import { useEffect, useMemo, useState, useRef } from 'react'
import type { FormEvent } from 'react'
import { v4 as uuid } from 'uuid'
import { solveMathProblem, generateGradePracticeQuiz } from '../services/math.service'
import type { MathSolution, GradePracticeQuiz } from '../services/math.service'
import { useAppState } from '../context/AppState'
import { useStudyTimeTracker } from '../hooks/useStudyTimeTracker'
import { handleError } from '../utils/errorHandler'
import { debugWarn } from '../utils/debug'
import { trackEvent } from '../services/analytics.service'
import '../styles/math.css'

const GRADES = [
  '1st Grade', 
  '2nd Grade', 
  '3rd Grade', 
  '4th Grade', 
  '5th Grade', 
  '6th Grade', 
  '7th Grade', 
  '8th Grade', 
  'High School', 
  'College',
  'Algebra',
  'Geometry',
  'Trigonometry',
  'Calculus',
  'Statistics',
  'Advanced Math'
]

type Mode = 'overview' | 'solver' | 'practice'

type SolverState = {
  input: string
  result: MathSolution | null
  loading: boolean
  error: string | null
  attachments: File[]
}

type PracticeState = {
  grade: string
  quiz: GradePracticeQuiz | null
  loading: boolean
  error: string | null
  currentQuestionIndex: number
  answers: Record<string, string>
  showResults: boolean
  correctAnswers: number
}

const MAX_SOLVER_FILE_MB = 25

export default function MathPage() {
  // Track study time automatically
  useStudyTimeTracker()
  
  const { currentMathSolution, setCurrentMathSolution, clearCurrentMathSolution, settings, setSettings, addProject, setActiveProject, projects, activeProjectId, subscription } = useAppState()
  const [mode, setMode] = useState<Mode>('overview')
  const [solver, setSolver] = useState<SolverState>({ 
    input: currentMathSolution?.input || '', 
    result: currentMathSolution?.result || null, 
    loading: false, 
    error: null, 
    attachments: [] 
  })
  const [progressPercent, setProgressPercent] = useState(0)
  const [projectName, setProjectName] = useState('')
  const [showSaveModal, setShowSaveModal] = useState(false)
  const [saving, setSaving] = useState(false)
  
  // Load last selected grade from settings
  const [practice, setPractice] = useState<PracticeState>({
    grade: settings.lastSelectedGrade || '3rd Grade',
    quiz: null,
    loading: false,
    error: null,
    currentQuestionIndex: 0,
    answers: {},
    showResults: false,
    correctAnswers: 0,
  })
  
  const [animatedQuestions, setAnimatedQuestions] = useState<Set<string>>(new Set())
  const hasLoadedInitialSolution = useRef(false)
  
  // Simulate progress when loading
  useEffect(() => {
    if (solver.loading) {
      setProgressPercent(0)
      const interval = setInterval(() => {
        setProgressPercent((prev) => {
          if (prev >= 95) return 95 // Don't reach 100% until done
          return Math.min(prev + Math.random() * 8 + 2, 95)
        })
      }, 300)
      return () => clearInterval(interval)
    }
  }, [solver.loading])
  
  // Save grade selection when it changes
  useEffect(() => {
    if (practice.grade && practice.grade !== settings.lastSelectedGrade) {
      setSettings({ lastSelectedGrade: practice.grade })
    }
  }, [practice.grade, settings.lastSelectedGrade, setSettings])

  // Load persisted math solution on mount or from saved project
  useEffect(() => {
    // First check if we have a saved project to load
    if (activeProjectId) {
      const savedProject = projects.find(p => p.id === activeProjectId && p.projectType === 'math')
      if (savedProject && savedProject.mathSolution) {
        setSolver(prev => ({
          ...prev,
          result: savedProject.mathSolution || null,
        }))
        setMode('solver') // Switch to solver mode to show the solution
        hasLoadedInitialSolution.current = true
        return
      }
    }
    
    // Otherwise, load from currentMathSolution only once on mount (not on every change)
    // This prevents the input refresh loop when user is typing
    if (!hasLoadedInitialSolution.current && currentMathSolution && currentMathSolution.result) {
      setSolver(prev => ({
        ...prev,
        input: currentMathSolution.input,
        result: currentMathSolution.result,
      }))
      hasLoadedInitialSolution.current = true
    }
  }, [activeProjectId, projects]) // Removed currentMathSolution from dependencies to prevent refresh loop

  // Keep results visible when switching to overview - don't clear solver state

  async function handleSolverFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const files = event.target.files
    if (!files?.length) return

    const newFiles: File[] = []
    for (const file of Array.from(files)) {
      const sizeMb = file.size / (1024 * 1024)
      if (sizeMb > MAX_SOLVER_FILE_MB) {
        setSolver((prev) => ({ ...prev, error: `${file.name} exceeds ${MAX_SOLVER_FILE_MB} MB limit.` }))
        continue
      }
      newFiles.push(file)
    }

    if (newFiles.length) {
      setSolver((prev) => ({ ...prev, attachments: [...prev.attachments, ...newFiles], result: null, error: null }))
    }
    event.target.value = ''
  }

  async function handleSolve() {
    const trimmedInput = solver.input.trim()
    if (!trimmedInput && solver.attachments.length === 0) {
      setSolver((prev) => ({ ...prev, error: 'Enter a math problem or attach a file first.' }))
      return
    }
    const attachmentCount = solver.attachments.length
    void trackEvent('math_solve_attempt', {
      hasInput: Boolean(trimmedInput),
      attachmentCount,
      subscription,
    })
    setProgressPercent(0)
    setSolver((prev) => ({ ...prev, loading: true, error: null }))
    try {
      const result = await solveMathProblem(solver.input, solver.attachments, settings.outputLanguage, subscription)
      setProgressPercent(100)
      setSolver((prev) => {
        const newState = { ...prev, result, loading: false }
        // Persist the math solution
        setCurrentMathSolution({
          input: newState.input,
          attachments: newState.attachments.map(a => ({
            id: a.name,
            name: a.name,
            mimeType: a.type || 'application/octet-stream',
            size: a.size,
          })),
          result: newState.result,
        })
        return newState
      })
      void trackEvent('math_solve_success', {
        hasInput: Boolean(trimmedInput),
        attachmentCount,
        steps: result.solutionSteps?.length || 0,
        hasVisualExplanation: Boolean(result.visualExplanation?.trim()),
      })
      setTimeout(() => setProgressPercent(0), 500)
    } catch (error) {
      debugWarn('[MathPage] Error solving problem:', error)
      setProgressPercent(0)
      const errorMessage = handleError(error, 'Math problem solving')
      setSolver((prev) => ({ ...prev, loading: false, error: errorMessage }))
      void trackEvent('math_solve_failure', {
        error: errorMessage,
        hasInput: Boolean(trimmedInput),
        attachmentCount,
      })
    }
  }
  
  function handleClearMath() {
    setSolver({ input: '', result: null, loading: false, error: null, attachments: [] })
    clearCurrentMathSolution()
    setProjectName('')
    setShowSaveModal(false)
    hasLoadedInitialSolution.current = false // Reset so we can load again if needed
  }

  async function handleSaveProject(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    if (!solver.result || !projectName.trim()) {
      return
    }

    setSaving(true)
    try {
      const id = uuid()
      const project = {
        id,
        name: projectName.trim(),
        createdAt: new Date().toISOString(),
        summary: `Math Problem: ${solver.result.recognizedProblem}\n\nFinal Answer: ${solver.result.finalAnswer}`,
        keyPoints: solver.result.keyConcepts,
        projectType: 'math' as const,
        mathSolution: solver.result,
      }
      addProject(project)
      setActiveProject(id)
      setShowSaveModal(false)
      void trackEvent('project_saved', { source: 'math' })
      // Clear current math solution after saving
      clearCurrentMathSolution()
      setSolver({ input: '', result: null, loading: false, error: null, attachments: [] })
      setProjectName('')
    } catch (error) {
      debugWarn('[MathPage] Error saving project:', error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      void trackEvent('project_save_failure', { source: 'math', error: errorMessage })
    } finally {
      setSaving(false)
    }
  }

  async function handlePracticeGenerate() {
    setPractice((prev) => ({ ...prev, loading: true, error: null, quiz: null, currentQuestionIndex: 0, answers: {}, showResults: false, correctAnswers: 0 }))
    setAnimatedQuestions(new Set())
    void trackEvent('math_practice_attempt', { grade: practice.grade })
    try {
      const quizData = await generateGradePracticeQuiz(practice.grade, settings.outputLanguage)
      setPractice((prev) => ({ ...prev, quiz: quizData, loading: false }))
      void trackEvent('math_practice_success', {
        grade: practice.grade,
        questionCount: quizData.questions?.length || 0,
      })
    } catch (error) {
      debugWarn('[MathPage] Error generating practice quiz:', error)
      const errorMessage = handleError(error, 'Practice quiz generation')
      setPractice((prev) => ({ ...prev, loading: false, error: errorMessage }))
      void trackEvent('math_practice_failure', { grade: practice.grade, error: errorMessage })
    }
  }
  
  // Handle grade change and save
  function handleGradeChange(grade: string) {
    setPractice((prev) => ({ 
      ...prev, 
      grade, 
      quiz: null, 
      answers: {}, 
      showResults: false,
      currentQuestionIndex: 0,
    }))
    // Grade will be saved via useEffect above
  }

  function handlePracticeAnswer(questionId: string, option: string) {
    if (!practice.quiz || practice.showResults) return
    const question = practice.quiz.questions.find((q) => q.id === questionId)
    if (!question) return

    const isCorrect = option === question.correctAnswer
    setPractice((prev) => {
      const newAnswers = { ...prev.answers, [questionId]: option }
      const correctCount = practice.quiz!.questions.filter((q) => newAnswers[q.id] === q.correctAnswer).length
      return {
        ...prev,
        answers: newAnswers,
        correctAnswers: correctCount,
      }
    })

    if (isCorrect) {
      setAnimatedQuestions((prev) => new Set([...prev, questionId]))
    }
  }


  function handleRestartQuiz() {
    setPractice((prev) => ({ ...prev, currentQuestionIndex: 0, answers: {}, showResults: false, correctAnswers: 0 }))
    setAnimatedQuestions(new Set())
  }

  const currentQuestion = useMemo(() => {
    if (!practice.quiz) return null
    return practice.quiz.questions[practice.currentQuestionIndex] || null
  }, [practice.quiz, practice.currentQuestionIndex])

  const isLowerGrade = useMemo(() => {
    const index = GRADES.indexOf(practice.grade)
    return index !== -1 && index <= 6
  }, [practice.grade])

  return (
    <div className="math-page">
      {mode === 'overview' ? (
        <>
          <section className="math-card centered">
            <h1><span className="subtitle-badge">Math Laboratory</span></h1>
            <p className="lead">Select a mode to launch ClarifyIt&apos;s math specialists.</p>
            <div className="mode-grid">
              <button type="button" className="mode-card" onClick={() => setMode('solver')}>
                <span className="material-symbols-outlined">psychology</span>
                <div>
                  <h2><span className="subtitle-badge">Explain & Solve</span></h2>
                  <p>Upload a file or enter a problem to get guided, step-by-step support.</p>
                </div>
              </button>
              <button type="button" className="mode-card" onClick={() => setMode('practice')}>
                <span className="material-symbols-outlined">quiz</span>
                <div>
                  <h2><span className="subtitle-badge">Grade Practice</span></h2>
                  <p>Generate level-appropriate exercises and practice tests.</p>
                </div>
              </button>
            </div>
          </section>
          {solver.result ? (
            <section className="math-card">
              <div className="math-actions-bar">
                <button type="button" className="secondary" onClick={handleClearMath}>
                  Start New Problem
                </button>
                <button type="button" className="primary" onClick={() => setShowSaveModal(true)}>
                  Save to History
                </button>
              </div>
              <div className="solution">
                <h2><span className="subtitle-badge">Recognized Problem</span></h2>
                <p>{solver.result.recognizedProblem}</p>
                
                {/* Visual Explanation (SVG Diagram) */}
                {solver.result.visualExplanation && 
                 typeof solver.result.visualExplanation === 'string' &&
                 solver.result.visualExplanation.trim() &&
                 solver.result.visualExplanation.trim().startsWith('<svg') && (
                  <div className="visual-explanation-container">
                    <h3><span className="subtitle-badge">Visual Explanation</span></h3>
                    <div 
                      className="svg-wrapper"
                      dangerouslySetInnerHTML={{ 
                        __html: solver.result.visualExplanation.replace(/NaN/g, '0') 
                      }}
                    />
                  </div>
                )}
                
                <h2><span className="subtitle-badge">Final Answer</span></h2>
                <p className="final-answer">
                  {typeof solver.result.finalAnswer === 'string' 
                    ? solver.result.finalAnswer 
                    : JSON.stringify(solver.result.finalAnswer, null, 2)}
                </p>
                {solver.result.solutionSteps.length ? (
                  <div className="solution-steps">
                    <h3><span className="subtitle-badge">Solution Steps</span></h3>
                    <ol>
                      {solver.result.solutionSteps.map((step, index) => (
                        <li key={`${step.stepTitle}-${index}`}>
                          <strong>{step.stepTitle}</strong>
                          {step.calculation ? <p>{step.calculation}</p> : null}
                          <small>{step.explanation}</small>
                        </li>
                      ))}
                    </ol>
                  </div>
                ) : null}
                {solver.result.keyConcepts.length ? (
                  <div className="concepts">
                    <h3><span className="subtitle-badge">Key Concepts</span></h3>
                    <ul>
                      {solver.result.keyConcepts.map((concept) => (
                        <li key={concept}>{concept}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {solver.result.practiceProblems.length ? (
                  <div className="practice">
                    <h3><span className="subtitle-badge">Practice Problems</span></h3>
                    <ul>
                      {solver.result.practiceProblems.map((problem) => (
                        <li key={problem.problem}>
                          <strong>{problem.problem}</strong>
                          <span> → {problem.answer}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
              {showSaveModal ? (
                <form className="math-save-form" onSubmit={handleSaveProject}>
                  <h3>Save Math Solution</h3>
                  <input
                    type="text"
                    placeholder="Enter project name (e.g., Geometry Problem - Circle Area)"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    autoFocus
                  />
                  <div className="math-save-actions">
                    <button type="button" className="secondary" onClick={() => setShowSaveModal(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="primary" disabled={saving || !projectName.trim()}>
                      {saving ? 'Saving…' : 'Save'}
                    </button>
                  </div>
                </form>
              ) : null}
            </section>
          ) : null}
        </>
      ) : null}

      {mode === 'solver' ? (
        <section className="math-card">
          <header className="card-header">
            <button type="button" className="back-button" onClick={() => setMode('overview')}>
              <span className="material-symbols-outlined">arrow_back</span>
              Back to Modes
            </button>
            <h1><span className="subtitle-badge">Explain & Solve</span></h1>
          </header>
          {solver.result ? (
            <>
              <div className="math-actions-bar">
                <button type="button" className="secondary" onClick={handleClearMath}>
                  Start New Problem
                </button>
              </div>
              <div className="solution">
                <h2><span className="subtitle-badge">Recognized Problem</span></h2>
                <p>{solver.result.recognizedProblem}</p>
                
                {/* Visual Explanation (SVG Diagram) */}
                {solver.result.visualExplanation && 
                 typeof solver.result.visualExplanation === 'string' &&
                 solver.result.visualExplanation.trim() &&
                 solver.result.visualExplanation.trim().startsWith('<svg') && (
                  <div className="visual-explanation-container">
                    <h3><span className="subtitle-badge">Visual Explanation</span></h3>
                    <div 
                      className="svg-wrapper"
                      dangerouslySetInnerHTML={{ 
                        __html: solver.result.visualExplanation.replace(/NaN/g, '0') 
                      }}
                    />
                  </div>
                )}
                
                <h2><span className="subtitle-badge">Final Answer</span></h2>
                <p className="final-answer">
                  {typeof solver.result.finalAnswer === 'string' 
                    ? solver.result.finalAnswer 
                    : JSON.stringify(solver.result.finalAnswer, null, 2)}
                </p>
                {solver.result.solutionSteps.length ? (
                  <div className="solution-steps">
                    <h3><span className="subtitle-badge">Solution Steps</span></h3>
                    <ol>
                      {solver.result.solutionSteps.map((step, index) => (
                        <li key={`${step.stepTitle}-${index}`}>
                          <strong>{step.stepTitle}</strong>
                          {step.calculation ? <p>{step.calculation}</p> : null}
                          <small>{step.explanation}</small>
                        </li>
                      ))}
                    </ol>
                  </div>
                ) : null}
                {solver.result.keyConcepts.length ? (
                  <div className="concepts">
                    <h3><span className="subtitle-badge">Key Concepts</span></h3>
                    <ul>
                      {solver.result.keyConcepts.map((concept) => (
                        <li key={concept}>{concept}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {solver.result.practiceProblems.length ? (
                  <div className="practice">
                    <h3><span className="subtitle-badge">Practice Problems</span></h3>
                    <ul>
                      {solver.result.practiceProblems.map((problem) => (
                        <li key={problem.problem}>
                          <strong>{problem.problem}</strong>
                          <span> → {problem.answer}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <textarea
                placeholder="e.g., Solve for x: 3x - 5 = 10"
                value={solver.input}
                onChange={(event) => {
                  const newInput = event.target.value
                  setSolver((prev) => ({ ...prev, input: newInput }))
                  // Don't update currentMathSolution on every keystroke to prevent refresh loop
                  // It will be updated when solving or saving instead
                }}
              />
              <div className="solver-upload">
                <label>
                  <span className="material-symbols-outlined">upload</span>
                  Attach math file
                  <input type="file" accept="*/*" multiple hidden onChange={handleSolverFiles} />
                </label>
                {solver.attachments.length ? (
                  <span className="upload-count">{solver.attachments.length} attachment(s) ready</span>
                ) : null}
              </div>
              <button type="button" className="primary" onClick={handleSolve} disabled={solver.loading}>
                {solver.loading ? 'Solving…' : 'Solve & Explain'}
              </button>
              {solver.loading ? (
                <div className="analysis-progress">
                  <div className="progress-animation">
                    <div className="circular-progress">
                      <svg className="progress-ring" width="120" height="120">
                        <circle
                          className="progress-ring-background"
                          cx="60"
                          cy="60"
                          r="54"
                          fill="none"
                          strokeWidth="8"
                        />
                        <circle
                          className="progress-ring-fill"
                          cx="60"
                          cy="60"
                          r="54"
                          fill="none"
                          strokeWidth="8"
                          strokeDasharray={`${(progressPercent / 100) * 339.29} 339.29`}
                          strokeDashoffset="0"
                        />
                      </svg>
                      <div className="progress-percentage">{Math.round(progressPercent)}%</div>
                    </div>
                    <p className="progress-text">Analyzing your math problem... This may take a moment for complex problems.</p>
                  </div>
                </div>
              ) : null}
              {solver.error ? <p className="error-text">{solver.error}</p> : null}
            </>
          )}
        </section>
      ) : null}

      {mode === 'practice' ? (
        <section className={`math-card practice-card ${isLowerGrade ? 'animated' : ''}`}>
          <header className="card-header">
            <button 
              type="button" 
              className="back-button" 
              onClick={() => setMode('overview')}
            >
              <span className="material-symbols-outlined">arrow_back</span>
              Back to Math Laboratory
            </button>
            <h1><span className="subtitle-badge">Grade Practice</span></h1>
          </header>
          
          {/* ALWAYS show grade selector at the top */}
          <div className="adventure-controls" style={{ marginBottom: '20px' }}>
            <label htmlFor="grade-select">Select Level</label>
            <select
              id="grade-select"
              value={practice.grade}
              onChange={(event) => handleGradeChange(event.target.value)}
              disabled={practice.loading}
            >
              {GRADES.map((grade) => (
                <option key={grade}>{grade}</option>
              ))}
            </select>
            {practice.error ? <p className="error-text">{practice.error}</p> : null}
          </div>
          
          {/* Show different content based on state */}
          {!practice.quiz && !practice.showResults ? (
            <>
              <button type="button" className="primary" onClick={handlePracticeGenerate} disabled={practice.loading}>
                {practice.loading ? 'Generating…' : 'Generate Practice Quiz'}
              </button>
              <p className="status-text">Choose a grade level and generate a practice quiz to begin.</p>
            </>
          ) : practice.showResults && practice.quiz ? (
            <div className="quiz-results">
              <h2><span className="subtitle-badge">Quiz Complete!</span></h2>
              <p className="final-score">
                You scored {practice.correctAnswers} out of {practice.quiz.questions.length}!
              </p>
              <div className="results-breakdown">
                {practice.quiz.questions.map((question) => {
                  const userAnswer = practice.answers[question.id]
                  const isCorrect = userAnswer === question.correctAnswer
                  return (
                    <div key={question.id} className={`question-result ${isCorrect ? 'correct' : 'incorrect'}`}>
                      <div className="question-header">
                        <span className="material-symbols-outlined">{isCorrect ? 'check_circle' : 'cancel'}</span>
                        <h3>{question.question}</h3>
                      </div>
                      <p className="user-answer">Your answer: {userAnswer || 'Not answered'}</p>
                      {!isCorrect && (
                        <div className="explanation-section">
                          <p className="correct-answer">Correct answer: {question.correctAnswer}</p>
                          <p className="explanation">{question.explanation}</p>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
              <button type="button" className="primary" onClick={handleRestartQuiz}>
                Try Again
              </button>
            </div>
          ) : currentQuestion && practice.quiz ? (
            <div className={`quiz-question-card ${isLowerGrade ? 'kid-friendly' : ''}`}>
              <div className="quiz-progress">
                Question {practice.currentQuestionIndex + 1} of {practice.quiz.questions.length}
              </div>
              <h2 className={`question-text ${isLowerGrade ? 'bounce-in' : ''}`}>{currentQuestion.question}</h2>
              <div className={`options-grid options-vertical ${isLowerGrade ? 'playful' : ''}`}>
                {currentQuestion.options.map((option, index) => {
                  const isSelected = practice.answers[currentQuestion.id] === option
                  const isCorrect = option === currentQuestion.correctAnswer
                  const showAnswer = practice.answers[currentQuestion.id] !== undefined
                  const isAnimated = animatedQuestions.has(currentQuestion.id) && isCorrect && isSelected
                  
                  return (
                    <button
                      key={`${currentQuestion.id}-${option}-${index}`}
                      type="button"
                      className={`option option-entrance ${isSelected ? 'selected' : ''} ${showAnswer && isCorrect ? 'correct' : ''} ${showAnswer && isSelected && !isCorrect ? 'incorrect' : ''} ${isAnimated ? 'animate-correct' : ''} ${isLowerGrade ? 'wiggle-on-hover' : ''}`}
                      onClick={() => handlePracticeAnswer(currentQuestion.id, option)}
                      disabled={showAnswer}
                      style={{ '--option-index': index } as React.CSSProperties}
                    >
                      {option}
                    </button>
                  )
                })}
              </div>
              {practice.answers[currentQuestion.id] && (
                <div className={`answer-feedback ${isLowerGrade ? 'celebrate' : ''}`}>
                  {practice.answers[currentQuestion.id] === currentQuestion.correctAnswer ? (
                    <div className="correct-celebration">
                      <p className="correct-message">
                        {isLowerGrade ? '🎉 Correct! Awesome work! 🌟' : 'Correct! Great job!'}
                      </p>
                      {isLowerGrade && (
                        <div className="celebration-stars">
                          <span className="star">⭐</span>
                          <span className="star">⭐</span>
                          <span className="star">⭐</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="incorrect-explanation">
                      <p className="incorrect-message">Not quite. Here's the explanation:</p>
                      <p className="explanation-text">{currentQuestion.explanation}</p>
                    </div>
                  )}
                  <button 
                    type="button" 
                    className="primary" 
                    onClick={() => {
                      if (practice.currentQuestionIndex < practice.quiz!.questions.length - 1) {
                        setPractice((prev) => ({ ...prev, currentQuestionIndex: prev.currentQuestionIndex + 1 }))
                      } else {
                        setPractice((prev) => ({ ...prev, showResults: true }))
                      }
                    }}
                  >
                    {practice.currentQuestionIndex < practice.quiz!.questions.length - 1 ? 'Next Question' : 'View Results'}
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  )
}
