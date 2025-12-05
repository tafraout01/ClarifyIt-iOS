import { useEffect, useMemo, useState, useRef } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { v4 as uuid } from 'uuid'
import { useAppState } from '../context/AppState'
import type { Flashcard, QuizQuestion, QuizOption } from '../context/AppState'
import { useStudyTimeTracker } from '../hooks/useStudyTimeTracker'
import { getTierLimits } from '../utils/tierLimits'
import { UpgradePrompt } from '../components/UpgradePrompt'
import { exportTranscriptionToPDF } from '../utils/pdfExport'
import { handleError } from '../utils/errorHandler'
import { debugError, debugWarn, debugLog } from '../utils/debug'
import { trackEvent } from '../services/analytics.service'
import '../styles/analysis.css'

type AnalysisAttachment = {
  id: string
  file: File
  name: string
  mimeType: string
  size: number
}

const MAX_FILE_SIZE_MB = 45
const MAX_AUDIO_SIZE_MB = 100
const MAX_INPUT_LENGTH = 15000

const functionsBaseUrl = import.meta.env.VITE_SUPABASE_FUNCTIONS_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export default function AnalysisPage() {
  // Track study time automatically
  useStudyTimeTracker()
  
  const {
    settings,
    addProject,
    setActiveProject,
    currentAnalysis,
    setCurrentAnalysis,
    clearCurrentAnalysis,
    subscription,
    projects,
    activeProjectId,
  } = useAppState()
  const navigate = useNavigate()

  // Initialize from persisted state if available
  const [inputText, setInputText] = useState(currentAnalysis?.inputText || '')
  const [attachments, setAttachments] = useState<AnalysisAttachment[]>([])
  const [projectName, setProjectName] = useState(currentAnalysis?.projectName || '')
  const [suggestedProjectName, setSuggestedProjectName] = useState(currentAnalysis?.suggestedProjectName || '')
  const [summary, setSummary] = useState(currentAnalysis?.summary || '')
  const [keyPoints, setKeyPoints] = useState<string[]>(currentAnalysis?.keyPoints || [])
  const [flashcards, setFlashcards] = useState<Flashcard[]>(currentAnalysis?.flashcards || [])
  const [quiz, setQuiz] = useState<QuizQuestion[]>(currentAnalysis?.quiz || [])
  const [showTitleModal, setShowTitleModal] = useState(false)
  const [transcriptionText, setTranscriptionText] = useState<string>('') // Raw transcription text from audio files

  const [loading, setLoading] = useState({
    summary: false,
    save: false,
    export: false,
  })
  const [progressPercent, setProgressPercent] = useState(0)

  // Load persisted analysis on mount
  useEffect(() => {
    if (currentAnalysis && (currentAnalysis.summary || currentAnalysis.keyPoints.length || currentAnalysis.flashcards.length || currentAnalysis.quiz.length)) {
      setInputText(currentAnalysis.inputText)
      setProjectName(currentAnalysis.projectName)
      setSuggestedProjectName(currentAnalysis.suggestedProjectName)
      setSummary(currentAnalysis.summary)
      setKeyPoints(currentAnalysis.keyPoints)
      setFlashcards(currentAnalysis.flashcards)
      setQuiz(currentAnalysis.quiz)
      // Show modal if we have a suggested name and summary but no project name saved
      if (currentAnalysis.suggestedProjectName && currentAnalysis.summary && !currentAnalysis.projectName) {
        setShowTitleModal(true)
      }
    }
  }, [currentAnalysis])

  // Load project data when activeProjectId is set (e.g., from history page "Review Analysis" button)
  useEffect(() => {
    // Only load if we don't have currentAnalysis (to avoid overwriting current work)
    if (!currentAnalysis && activeProjectId) {
      const project = projects.find(p => p.id === activeProjectId)
      if (project) {
        // Load project data into state
        setProjectName(project.name)
        setSummary(project.summary || '')
        setKeyPoints(project.keyPoints || [])
        setFlashcards(project.flashcards || [])
        setQuiz(project.quiz || [])
        // Note: inputText and attachments are not saved in projects, so they stay empty
        // Transcription text is also not saved (temporary only)
      }
    }
  }, [activeProjectId, projects, currentAnalysis])

  // Use a ref to track currentAnalysis for comparison without causing re-renders
  const currentAnalysisRef = useRef(currentAnalysis)
  
  // Update ref when currentAnalysis changes
  useEffect(() => {
    currentAnalysisRef.current = currentAnalysis
  }, [currentAnalysis])

  // Simulate progress when loading
  useEffect(() => {
    if (loading.summary) {
      const interval = setInterval(() => {
        setProgressPercent((prev) => {
          if (prev >= 95) return 95 // Don't reach 100% until done
          return Math.min(prev + Math.random() * 8 + 2, 95)
        })
      }, 300)
      return () => clearInterval(interval)
    }
  }, [loading.summary])

  const chunkCount = useMemo(() => {
    const safeText = inputText.replace(/\s+/g, ' ').trim()
    if (!safeText) return 0
    return Math.ceil(safeText.length / 1800)
  }, [inputText])


  function handleTextChange(event: ChangeEvent<HTMLTextAreaElement>) {
    const value = event.target.value.slice(0, MAX_INPUT_LENGTH)
    setInputText(value)
  }

  function resetResults() {
    setSummary('')
    setKeyPoints([])
    setFlashcards([])
    setQuiz([])
    setProjectName('')
    setSuggestedProjectName('')
    setTranscriptionText('') // Clear transcription text
    setShowTitleModal(false)
    clearCurrentAnalysis()
  }


  function handleClear() {
    setInputText('')
    setAttachments([])
    setActiveProject(null) // Clear active project to prevent reloading from history
    resetResults()
  }

  function createAttachment(file: File): AnalysisAttachment {
    return {
      id: uuid(),
      file,
      name: file.name,
      mimeType: file.type || 'application/octet-stream',
      size: file.size,
    }
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files
    if (!files?.length) return

    const tierLimits = getTierLimits(subscription)
    const newAttachments: AnalysisAttachment[] = []
    for (const file of Array.from(files)) {
      const sizeMb = file.size / (1024 * 1024)
      const isAudio = file.type.startsWith('audio/')
      
      // Check if audio transcription is allowed for this tier
      if (isAudio && !tierLimits.audioTranscription) {
        alert('Audio transcription is only available for Pro and Premium subscribers. Please upgrade to use audio files.')
        continue
      }
      
      const limit = isAudio ? MAX_AUDIO_SIZE_MB : MAX_FILE_SIZE_MB
      if (sizeMb > limit) {
        debugWarn(`${file.name} is too large. ${isAudio ? 'Audio files' : 'Files'} must be under ${limit} MB.`)
        continue
      }
      // Allow all file types - no restriction
      newAttachments.push(createAttachment(file))
    }

    if (newAttachments.length) {
      setAttachments((prev) => [...prev, ...newAttachments])
      resetResults()
      window.setTimeout(() => {
        if (!loading.summary) {
          void handleGenerateToolkit()
        }
      }, 0)
    }
    event.target.value = ''
  }

  function removeAttachment(id: string) {
    setAttachments((prev) => prev.filter((file) => file.id !== id))
    resetResults()
  }

  async function handleGenerateToolkit() {
    const trimmedInput = inputText.trim()
    if (!trimmedInput && !attachments.length) {
      return
    }

    const attachmentCount = attachments.length
    const hasAudioAttachment = attachments.some((attachment) => attachment.mimeType?.startsWith('audio/'))

    void trackEvent('analysis_generate_attempt', {
      hasText: Boolean(trimmedInput),
      textLength: trimmedInput.length,
      attachmentCount,
      hasAudioAttachment,
      subscription,
    })

    setProgressPercent(0)
    setLoading((prev) => ({ ...prev, summary: true }))

    try {
      const formData = new FormData()
      formData.append('mode', 'analysis')
      formData.append('notes', inputText)
      formData.append('flashcardCount', String(settings.flashcardsPerSet))
      formData.append('quizCount', String(settings.quizQuestions))
      formData.append('quizDifficulty', settings.quizDifficulty)
      formData.append('language', settings.outputLanguage)
      formData.append('userTier', subscription) // Pass user tier for Smart Router
      attachments.forEach((attachment) => {
        formData.append('files', attachment.file, attachment.name)
      })

      const response = await fetch(`${functionsBaseUrl}/analyze`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${supabaseAnonKey}`,
        },
        body: formData,
      })

      if (!response.ok) {
        throw new Error('Could not analyze those files. Try using clearer text or PDF formats.')
      }

      const payload = await response.json()
      
      // Extract transcription if present (for audio files)
      if (payload.transcription && typeof payload.transcription === 'string') {
        setTranscriptionText(payload.transcription)
        debugLog('[AnalysisPage] Transcription received:', payload.transcription.length, 'characters')
      } else {
        setTranscriptionText('') // Clear if no transcription
      }
      
      const rawText: string | undefined =
        payload?.candidates?.[0]?.content?.parts?.[0]?.text ||
        payload?.candidates?.[0]?.output ||
        payload?.outputText

      if (!rawText) {
        throw new Error('Received an unexpected response.')
      }

      // Extract JSON from markdown code blocks if present
      let jsonText = rawText.trim()
      const codeBlockMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)```/)
      if (codeBlockMatch) {
        jsonText = codeBlockMatch[1].trim()
      }

      let parsed: any
      try {
        parsed = JSON.parse(jsonText)
      } catch (error) {
        debugError('Unable to parse response', error, jsonText)
        throw new Error('Received data in an unexpected format.')
      }

      const insufficient = parsed.summary?.toUpperCase?.() === 'INSUFFICIENT'

      const newSummary = insufficient ? '' : parsed.summary ?? ''
      const newKeyPoints = insufficient ? [] : Array.isArray(parsed.keyPoints) ? parsed.keyPoints.filter(Boolean) : []
      const newSuggestedName = parsed.projectName ?? ''
      
      setSummary(newSummary)
      setKeyPoints(newKeyPoints)
      setSuggestedProjectName(newSuggestedName)
      setProjectName(newSuggestedName) // Auto-set the suggested name

      const flashcardResults: Flashcard[] = Array.isArray(parsed.flashcards)
        ? parsed.flashcards.map((card: any, index: number) => ({
            id: crypto.randomUUID(),
            front: card.term ?? `Card ${index + 1}`,
            back: card.definition ?? '',
            source: card.source,
          }))
        : []

      const quizQuestions: QuizQuestion[] = Array.isArray(parsed.quiz?.questions)
        ? parsed.quiz.questions.map((question: any) => {
            const options: QuizOption[] = Array.isArray(question.options)
              ? question.options.map((option: any) => ({
                  id: crypto.randomUUID(),
                  label: option.label ?? 'A',
                  text: option.text ?? '',
                }))
              : []
            const correctId = options.find((option) => option.label === question.correctAnswer)?.id || options[0]?.id
            return {
              id: crypto.randomUUID(),
              question: question.question ?? '',
              options,
              correctOptionId: correctId,
              explanation: question.stepByStepSolution ?? '',
              source: question.source,
            }
          })
        : []

      setFlashcards(flashcardResults)
      setQuiz(quizQuestions)
      
      // Show title suggestion modal if we have a suggested name and results (and project not yet saved)
      if (newSuggestedName && newSummary && !insufficient) {
        setShowTitleModal(true)
        setProjectName(newSuggestedName) // Pre-fill with suggested name
      }
      
      // Persist the analysis results immediately
      setCurrentAnalysis({
        inputText,
        attachments: attachments.map(a => ({
          id: a.id,
          name: a.name,
          mimeType: a.mimeType,
          size: a.size,
        })),
        summary: newSummary,
        keyPoints: newKeyPoints,
        flashcards: flashcardResults,
        quiz: quizQuestions,
        projectName: newSuggestedName,
        suggestedProjectName: newSuggestedName,
      })
      
      void trackEvent('analysis_generate_success', {
        summaryLength: newSummary.length,
        keyPointCount: newKeyPoints.length,
        flashcardCount: flashcardResults.length,
        quizQuestionCount: quizQuestions.length,
        insufficient,
        attachmentCount,
        hasAudioAttachment,
        textLength: trimmedInput.length,
      })
      setProgressPercent(100)
    } catch (error) {
      debugError('[AnalysisPage] Error generating analysis:', error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      void trackEvent('analysis_generate_failure', {
        error: errorMessage,
        attachmentCount,
        hasAudioAttachment,
        hasText: Boolean(trimmedInput),
      })
      setSummary('')
      setKeyPoints([])
      setFlashcards([])
      setQuiz([])
      setProgressPercent(0)
    } finally {
      setLoading((prev) => ({ ...prev, summary: false }))
      setTimeout(() => setProgressPercent(0), 500)
    }
  }

  async function handleSaveProject(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    if (!summary || !projectName.trim()) {
      return
    }

    setLoading((prev) => ({ ...prev, save: true }))
    const hadFlashcards = flashcards.length > 0
    const hadQuiz = quiz.length > 0
    try {
      const id = uuid()
      const project = {
        id,
        name: projectName.trim(),
        createdAt: new Date().toISOString(),
        summary,
        keyPoints,
        flashcards: flashcards.length ? flashcards : undefined,
        quiz: quiz.length ? quiz : undefined,
      }
      addProject(project)
      setActiveProject(id)
      setShowTitleModal(false)
      void trackEvent('project_saved', {
        source: 'analysis',
        hasFlashcards: hadFlashcards,
        hasQuiz: hadQuiz,
      })
      // Clear current analysis after saving (results will be in project history)
      clearCurrentAnalysis()
      // Reset local state
      setSummary('')
      setKeyPoints([])
      setFlashcards([])
      setQuiz([])
      setProjectName('')
      setSuggestedProjectName('')
      setInputText('')
      setAttachments([])
      setTranscriptionText('') // Clear transcription text
    } catch (error) {
      debugWarn('[AnalysisPage] Error saving project:', error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      void trackEvent('project_save_failure', { source: 'analysis', error: errorMessage })
    } finally {
      setLoading((prev) => ({ ...prev, save: false }))
    }
  }

  function handleAcceptTitle() {
    // Use the suggested name and save
    if (suggestedProjectName.trim()) {
      setProjectName(suggestedProjectName)
      // Small delay to ensure state is updated
      setTimeout(() => {
        handleSaveProject()
      }, 0)
    }
  }
  
  // Update persistence when data changes
  useEffect(() => {
    if (summary || keyPoints.length || flashcards.length || quiz.length) {
      // Only update if data has actually changed to prevent infinite loops
      const currentData = {
        summary,
        keyPoints,
        flashcards,
        quiz,
        projectName,
        suggestedProjectName,
        inputText,
      }
      
      // Use ref to get latest value without adding to dependency array (prevents infinite loop)
      const existingData = currentAnalysisRef.current ? {
        summary: currentAnalysisRef.current.summary,
        keyPoints: currentAnalysisRef.current.keyPoints,
        flashcards: currentAnalysisRef.current.flashcards,
        quiz: currentAnalysisRef.current.quiz,
        projectName: currentAnalysisRef.current.projectName,
        suggestedProjectName: currentAnalysisRef.current.suggestedProjectName,
        inputText: currentAnalysisRef.current.inputText,
      } : null

      // Check if data has actually changed
      const hasChanged = !existingData || 
        existingData.summary !== currentData.summary ||
        JSON.stringify(existingData.keyPoints) !== JSON.stringify(currentData.keyPoints) ||
        JSON.stringify(existingData.flashcards) !== JSON.stringify(currentData.flashcards) ||
        JSON.stringify(existingData.quiz) !== JSON.stringify(currentData.quiz) ||
        existingData.projectName !== currentData.projectName ||
        existingData.suggestedProjectName !== currentData.suggestedProjectName ||
        existingData.inputText !== currentData.inputText

      if (hasChanged) {
        setCurrentAnalysis({
          inputText,
          attachments: attachments.map(a => ({
            id: a.id,
            name: a.name,
            mimeType: a.mimeType,
            size: a.size,
          })),
          summary,
          keyPoints,
          flashcards,
          quiz,
          projectName,
          suggestedProjectName,
        })
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summary, keyPoints, flashcards, quiz, projectName, suggestedProjectName, inputText, attachments])
  // NOTE: Removed currentAnalysis from dependencies to prevent infinite loop

  const canOpenStudyTools = summary.trim().length > 0 && flashcards.length > 0 && quiz.length > 0

  const hasAnyData = summary || keyPoints.length > 0 || flashcards.length > 0 || quiz.length > 0

  // Check if there's an audio file uploaded
  const hasAudioFile = useMemo(() => {
    return attachments.some(attachment => attachment.mimeType.startsWith('audio/'))
  }, [attachments])

  // Check if transcription is available (audio file + raw transcription text + analysis completed)
  const hasTranscription = useMemo(() => {
    return hasAudioFile && transcriptionText.trim().length > 0 && summary.trim().length > 0
  }, [hasAudioFile, transcriptionText, summary])

  // Handle PDF export
  async function handleExportTranscription() {
    if (!transcriptionText.trim() || !hasAudioFile) {
      alert('No transcription available to export.')
      return
    }

    setLoading(prev => ({ ...prev, export: true }))
    try {
      const filename = projectName.trim() || 
        attachments.find(a => a.mimeType.startsWith('audio/'))?.name.replace(/\.[^/.]+$/, '') || 
        'transcription'
      
      await exportTranscriptionToPDF(transcriptionText.trim(), filename)
    } catch (error: any) {
      debugError('[AnalysisPage] Error exporting transcription:', error)
      const errorMessage = handleError(error, 'Export transcription')
      alert(errorMessage)
    } finally {
      setLoading(prev => ({ ...prev, export: false }))
    }
  }

  return (
    <div className="analysis-page">
      {!hasAnyData ? (
        <section className="analysis-card analysis-input">
          <h2>Study Material</h2>
          <p className="status-text">
            Paste notes or upload files (PDF, spreadsheets, images{getTierLimits(subscription).audioTranscription ? ', audio up to ~60 minutes' : ''}). AI will analyze
            them to build your study kit.
          </p>
          {!getTierLimits(subscription).audioTranscription && (
            <UpgradePrompt tier={subscription} feature="audio" />
          )}
          <textarea
            placeholder="Paste notes here..."
            value={inputText}
            onChange={handleTextChange}
          />
          <div className="upload-row">
            <label>
              <span className="material-symbols-outlined">upload</span>
              Upload files
              <input
                type="file"
                multiple
                accept="*/*"
                hidden
                onChange={handleFile}
              />
            </label>
            <button type="button" className="secondary" onClick={handleClear}>
              Clear
            </button>
            <span className="status-text">
              {inputText.length}/{MAX_INPUT_LENGTH} characters · {chunkCount} chunk(s)
            </span>
          </div>
          {attachments.length ? (
            <div className="attachment-list">
              <h3>Attached Files</h3>
              <ul>
                {attachments.map((item) => (
                  <li key={item.id}>
                    <span className="material-symbols-outlined">attach_file</span>
                    <div>
                      <strong>{item.name}</strong>
                      <small>{(item.size / (1024 * 1024)).toFixed(1)} MB • {item.mimeType}</small>
                    </div>
                    <button type="button" onClick={() => removeAttachment(item.id)}>
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="analysis-actions">
            <button
              type="button"
              className="primary"
              onClick={() => handleGenerateToolkit()}
              disabled={loading.summary}
            >
              {loading.summary ? 'Generating…' : 'Generate Learning Toolkit'}
            </button>
          </div>
          {loading.summary ? (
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
                <p className="progress-text">Analyzing your documents... This may take a moment for large files.</p>
              </div>
            </div>
          ) : null}
        </section>
      ) : (
        <div className="analysis-card analysis-actions-bar" style={{ marginBottom: '24px' }}>
          <button type="button" className="primary" onClick={handleClear}>
            Start New Analysis
          </button>
        </div>
      )}

      {summary || keyPoints.length ? (
        <section className="analysis-card">
          <h2><span className="subtitle-badge">Summary</span></h2>
          {summary ? <p>{summary}</p> : <p className="status-text">No summary available yet.</p>}
          {keyPoints.length ? (
            <div>
              <h3><span className="subtitle-badge">Key Points</span></h3>
              <ul className="key-points">
                {keyPoints.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {summary ? (
            <div className="analysis-links">
              <Link
                to="/chat"
                className="link-button"
                state={{ summary, keyPoints, projectName: projectName || 'Unsaved Project' }}
              >
                Ask questions about this project in Chat
              </Link>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Export Transcription PDF - separate section for audio files only, before flashcards/quiz */}
      {hasTranscription ? (
        <section className="analysis-card">
          <h2><span className="subtitle-badge">Transcription Export</span></h2>
          <p className="transcription-warning">
            ⚠️ <strong>Transcription is temporary:</strong> Download the PDF now if you want to save it. 
            The transcription will be removed when you save this project or start a new analysis.
          </p>
          <div className="analysis-export-section">
            <button
              type="button"
              className="secondary export-button"
              onClick={handleExportTranscription}
              disabled={loading.export}
            >
              <span className="material-symbols-outlined">picture_as_pdf</span>
              {loading.export ? 'Exporting...' : 'Export Transcription PDF'}
            </button>
          </div>
        </section>
      ) : null}

      {flashcards.length > 0 ? (
        <section className="analysis-card study-tools-card">
          <h2><span className="subtitle-badge">Flashcards</span></h2>
          <p className="status-text">Open the flashcard view to study the generated deck.</p>
          <div className="study-tools-actions">
            <button
              type="button"
              className="primary"
              onClick={() =>
                navigate('/flashcards', {
                  state: {
                    flashcards,
                    projectName: projectName || 'Unsaved Project',
                    summary,
                  },
                })
              }
              disabled={!canOpenStudyTools}
            >
              Open Flashcards ({flashcards.length})
            </button>
          </div>
        </section>
      ) : null}

      {quiz.length > 0 ? (
        <section className="analysis-card study-tools-card">
          <h2><span className="subtitle-badge">Quiz</span></h2>
          <p className="status-text">Challenge yourself with the generated multiple-choice quiz.</p>
          <div className="study-tools-actions">
            <button
              type="button"
              className="primary"
              onClick={() =>
                navigate('/quiz', {
                  state: {
                    quiz,
                    projectName: projectName || 'Unsaved Project',
                    summary,
                  },
                })
              }
              disabled={!canOpenStudyTools}
            >
              Open Quiz ({quiz.length} questions)
            </button>
          </div>
        </section>
      ) : null}

      {summary ? (
        <>
          {showTitleModal && suggestedProjectName ? (
            <div className="analysis-card title-suggestion-modal">
              <h3>Suggested Project Title</h3>
              <p className="suggested-title">{suggestedProjectName}</p>
              <div className="title-modal-actions">
                <button type="button" className="primary" onClick={handleAcceptTitle} disabled={loading.save}>
                  {loading.save ? 'Saving…' : 'Save with This Title'}
                </button>
              </div>
              <form className="analysis-footer" onSubmit={handleSaveProject} style={{ marginTop: '12px' }}>
                <input
                  type="text"
                  placeholder="Or enter your own project name"
                  value={projectName}
                  onChange={(event) => setProjectName(event.target.value)}
                />
                <button type="submit" className="primary" disabled={loading.save || !projectName.trim()}>
                  {loading.save ? 'Saving…' : 'Save to History'}
                </button>
              </form>
            </div>
          ) : summary && !showTitleModal ? (
            <form className="analysis-card analysis-footer" onSubmit={handleSaveProject}>
              <input
                type="text"
                placeholder="Project name"
                value={projectName}
                onChange={(event) => setProjectName(event.target.value)}
              />
              <button type="submit" className="primary" disabled={loading.save || !projectName.trim()}>
                {loading.save ? 'Saving…' : 'Save to History'}
              </button>
            </form>
          ) : null}
        </>
      ) : null}

    </div>
  )
}
