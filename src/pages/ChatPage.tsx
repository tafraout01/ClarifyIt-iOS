import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAppState } from '../context/AppState'
import type { SpecialistMessage } from '../services/specialist.service'
import { askSpecialist } from '../services/specialist.service'
import { useStudyTimeTracker } from '../hooks/useStudyTimeTracker'
import { handleError } from '../utils/errorHandler'
import { debugWarn } from '../utils/debug'
import { trackEvent } from '../services/analytics.service'
import '../styles/chat.css'

export default function ChatPage() {
  const navigate = useNavigate()
  const location = useLocation()
  
  // Track study time automatically
  useStudyTimeTracker()
  
  const routeState = (location.state as { summary?: string; keyPoints?: string[]; projectName?: string } | null) || null
  const { projects, activeProjectId, setActiveProject, settings, subscription } = useAppState()
  const [messages, setMessages] = useState<SpecialistMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(activeProjectId || null)

  const activeProject = useMemo(() => {
    if (routeState?.summary && routeState.keyPoints) {
      return null
    }
    if (selectedProjectId) {
      return projects.find((project) => project.id === selectedProjectId) || null
    }
    if (activeProjectId) {
      return projects.find((project) => project.id === activeProjectId) || null
    }
    return projects[0] || null
  }, [projects, activeProjectId, selectedProjectId, routeState?.summary, routeState?.keyPoints])

  const contextSummary = routeState?.summary ?? activeProject?.summary ?? ''
  const contextKeyPoints = routeState?.keyPoints ?? activeProject?.keyPoints ?? []
  const contextName = routeState?.projectName ?? activeProject?.name ?? 'ClarifyIt Project'
  const isMathProject = activeProject?.projectType === 'math'
  const mathSolution = isMathProject ? activeProject?.mathSolution : null

  useEffect(() => {
    if (selectedProjectId && selectedProjectId !== activeProjectId) {
      setActiveProject(selectedProjectId)
    }
  }, [selectedProjectId, activeProjectId, setActiveProject])

  useEffect(() => {
    setMessages([])
    setError(null)
    setInput('')
  }, [contextName, contextSummary, selectedProjectId])

  async function handleSend(event?: React.FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    if (!contextSummary && !contextKeyPoints.length) {
      setError('Select a project or analyze a document first before starting a chat.')
      return
    }
    if (!input.trim()) return

    const userMessage: SpecialistMessage = { id: crypto.randomUUID(), role: 'user', text: input.trim() }
    setMessages((prev) => [...prev, userMessage])
    const currentInput = input.trim()
    setInput('')
    setError(null)
    setLoading(true)

    void trackEvent('chat_message_attempt', {
      projectId: activeProject?.id || null,
      hasContext: Boolean(contextSummary || contextKeyPoints.length),
      isMathProject,
      subscription,
    })

    try {
      const response = await askSpecialist(
        contextSummary, 
        contextKeyPoints, 
        [...messages, userMessage], 
        currentInput,
        settings.outputLanguage, // Pass the language setting
        mathSolution, // Pass math solution context for math projects
        subscription // Pass subscription tier for model routing
      )
      const assistantMessage: SpecialistMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        text: response.text,
        isAIGenerated: response.isAIGenerated,
        visualExplanation: response.visualExplanation, // Include SVG diagram if present
      }
      setMessages((prev) => [...prev, assistantMessage])
      void trackEvent('chat_message_success', {
        projectId: activeProject?.id || null,
        hasVisualExplanation: Boolean(response.visualExplanation?.trim()),
        isMathProject,
      })
    } catch (err) {
      debugWarn('[ChatPage] Error asking specialist:', err)
      const errorMessage = handleError(err, 'Specialist chat')
      setError(errorMessage)
      void trackEvent('chat_message_failure', {
        projectId: activeProject?.id || null,
        error: errorMessage,
        isMathProject,
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="chat-page">
      <header className="chat-header">
        <div>
          <h1><span className="subtitle-badge">AI Chat Assistant</span></h1>
          {projects.length > 0 && !routeState?.summary ? (
            <div className="project-selector">
              <label htmlFor="project-select">Select a topic:</label>
              <select
                id="project-select"
                value={selectedProjectId || ''}
                onChange={(event) => {
                  const projectId = event.target.value || null
                  setSelectedProjectId(projectId)
                  if (projectId) {
                    setActiveProject(projectId)
                  }
                }}
              >
                <option value="">-- Select a saved project --</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <p>Discuss: <strong>{contextName}</strong></p>
          )}
        </div>
      </header>

      {!contextSummary && !contextKeyPoints.length ? (
        <div className="chat-empty-state">
          <p>Select a project from the dropdown above or analyze a document to start chatting.</p>
          <button type="button" className="primary" onClick={() => navigate('/analysis')}>
            Go to Analysis
          </button>
        </div>
      ) : (
        <>
          <section className="chat-context">
            <details>
              <summary>View summary & key points</summary>
              <p>{contextSummary}</p>
              {contextKeyPoints.length ? (
                <ul>
                  {contextKeyPoints.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              ) : null}
            </details>
          </section>

          <section className="chat-history">
            {messages.length === 0 ? (
              <p className="placeholder">What would you like to know about this project?</p>
            ) : (
              messages.map((message) => (
                <article key={message.id} className={`bubble ${message.role}`}>
                  <p>{message.text}</p>
                  {message.role === 'assistant' && message.visualExplanation && message.visualExplanation.trim() && (
                    <div className="chat-visual-explanation">
                      <h4><span className="subtitle-badge">Visual Explanation</span></h4>
                      <div
                        className="chat-svg-wrapper"
                        dangerouslySetInnerHTML={{ __html: message.visualExplanation }}
                      />
                    </div>
                  )}
                  {message.role === 'assistant' && message.isAIGenerated && (
                    <div className="ai-generated-notice">
                      <span className="material-symbols-outlined">info</span>
                      <span>This information was AI-generated and may not be from your original document.</span>
                    </div>
                  )}
                </article>
              ))
            )}
          </section>
        </>
      )}

      {contextSummary || contextKeyPoints.length ? (
        <form className="chat-input" onSubmit={handleSend}>
          <input
            type="text"
            placeholder="Ask a question about your notes…"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            disabled={loading}
          />
          <button type="submit" className="primary" disabled={loading || !input.trim()}>
            {loading ? 'Thinking…' : 'Send'}
          </button>
        </form>
      ) : null}

      {error ? <p className="error-text">{error}</p> : null}
    </div>
  )
}
