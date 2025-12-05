import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppState } from '../context/AppState'
import '../styles/history.css'

export default function HistoryPage() {
  const navigate = useNavigate()
  const { projects, setActiveProject, removeProject } = useAppState()
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set())

  const sortedProjects = useMemo(
    () => [...projects].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [projects],
  )

  // Separate projects by type
  const analysisProjects = useMemo(
    () => sortedProjects.filter((p) => !p.projectType || p.projectType === 'analysis'),
    [sortedProjects],
  )

  const mathProjects = useMemo(
    () => sortedProjects.filter((p) => p.projectType === 'math'),
    [sortedProjects],
  )

  function toggleProject(projectId: string) {
    setExpandedProjects((prev) => {
      const next = new Set(prev)
      if (next.has(projectId)) {
        next.delete(projectId)
      } else {
        next.add(projectId)
      }
      return next
    })
  }

  function handleOpen(projectId: string, route: '/analysis' | '/flashcards' | '/quiz' | '/math', event: React.MouseEvent) {
    event.stopPropagation()
    setActiveProject(projectId)
    navigate(route)
  }

  function handleDelete(projectId: string, event: React.MouseEvent) {
    event.stopPropagation()
    const confirmed = window.confirm('Delete this project? This action cannot be undone.')
    if (!confirmed) return
    removeProject(projectId)
  }

  if (!sortedProjects.length) {
    return (
      <div className="history-page empty">
        <h1>History</h1>
        <p>No saved projects yet. Generate an analysis or solve a math problem to see it here.</p>
        <div className="empty-actions">
          <button type="button" className="primary" onClick={() => navigate('/analysis')}>
            Start New Analysis
          </button>
          <button type="button" className="primary" onClick={() => navigate('/math')}>
            Solve Math Problem
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="history-page">
      <header className="history-header">
        <div>
          <h1>Project History</h1>
          <p>Tap on any project to view details and actions.</p>
        </div>
        <div className="header-actions">
          <button type="button" className="primary" onClick={() => navigate('/analysis')}>
            New Analysis
          </button>
          <button type="button" className="primary" onClick={() => navigate('/math')}>
            Math Solver
          </button>
        </div>
      </header>

      {/* Analysis History Section */}
      {analysisProjects.length > 0 && (
        <section className="history-section analysis-section">
          <h2 className="section-title">
            <span className="material-symbols-outlined">article</span>
            Analysis History
          </h2>
          <div className="history-list">
            {analysisProjects.map((project) => {
              return renderProject(project)
            })}
          </div>
        </section>
      )}

      {/* Math History Section */}
      {mathProjects.length > 0 && (
        <section className="history-section math-section">
          <h2 className="section-title">
            <span className="material-symbols-outlined">calculate</span>
            Math History
          </h2>
          <div className="history-list">
            {mathProjects.map((project) => {
              return renderProject(project)
            })}
          </div>
        </section>
      )}
    </div>
  )

  function renderProject(project: typeof sortedProjects[0]) {
    const isExpanded = expandedProjects.has(project.id)
    const isMathProject = project.projectType === 'math'
    
    return (
      <article 
        key={project.id} 
        className={`history-folder ${isExpanded ? 'expanded' : ''} ${isMathProject ? 'math-project' : 'analysis-project'}`}
        onClick={() => toggleProject(project.id)}
      >
        <div className="folder-header">
          <div className="folder-icon">
            <span className="material-symbols-outlined">
              {isMathProject ? 'calculate' : isExpanded ? 'folder_open' : 'folder'}
            </span>
          </div>
          <div className="folder-info">
            <h2>{project.name}</h2>
            <time dateTime={project.createdAt}>
              {new Date(project.createdAt).toLocaleDateString()}
            </time>
          </div>
          <button 
            type="button" 
            className="folder-toggle"
            onClick={(e) => {
              e.stopPropagation()
              toggleProject(project.id)
            }}
            aria-label={isExpanded ? 'Collapse' : 'Expand'}
          >
            <span className="material-symbols-outlined">
              {isExpanded ? 'expand_less' : 'expand_more'}
            </span>
          </button>
        </div>
        
        {isExpanded && (
          <div className="folder-content">
            <p className="summary">{project.summary}</p>
            {project.keyPoints.length ? (
              <ul className="key-points">
                {project.keyPoints.map((point, idx) => (
                  <li key={idx}>{point}</li>
                ))}
              </ul>
            ) : null}
            {isMathProject && project.mathSolution ? (
              <div className="math-preview">
                <p><strong>Problem:</strong> {project.mathSolution.recognizedProblem}</p>
                <p><strong>Answer:</strong> {project.mathSolution.finalAnswer}</p>
              </div>
            ) : null}
            <div className="folder-actions">
              {isMathProject ? (
                <button type="button" onClick={(e) => handleOpen(project.id, '/math', e)}>
                  <span className="material-symbols-outlined">calculate</span>
                  View Math Solution
                </button>
              ) : (
                <>
                  <button type="button" onClick={(e) => handleOpen(project.id, '/analysis', e)}>
                    <span className="material-symbols-outlined">article</span>
                    Review Analysis
                  </button>
                  {project.flashcards?.length ? (
                    <button type="button" onClick={(e) => handleOpen(project.id, '/flashcards', e)}>
                      <span className="material-symbols-outlined">style</span>
                      Study Flashcards
                    </button>
                  ) : null}
                  {project.quiz?.length ? (
                    <button type="button" onClick={(e) => handleOpen(project.id, '/quiz', e)}>
                      <span className="material-symbols-outlined">quiz</span>
                      Take Quiz
                    </button>
                  ) : null}
                </>
              )}
              <button 
                type="button" 
                className="delete-action"
                onClick={(e) => handleDelete(project.id, e)}
              >
                <span className="material-symbols-outlined">delete</span>
                Delete
              </button>
            </div>
          </div>
        )}
      </article>
    )
  }
}
