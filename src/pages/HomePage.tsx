import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Capacitor } from '@capacitor/core'
import { useAppState } from '../context/AppStateContext'
import { useScrollAnimation } from '../hooks/useScrollAnimation'
import '../styles/home.css'

const featureHighlights = [
  {
    icon: 'auto_awesome',
    title: 'Step-by-Step Math Solver',
    description: 'From algebra to calculus, get clear, step-by-step solutions for any math problem. Just type it in or snap a photo to learn the concepts, not just the answers.',
  },
  {
    icon: 'forum',
    title: 'AI Chat Assistant',
    description: 'Chat with your documents. Ask questions, get clarifications, and dive deeper into the material with an intelligent study partner.',
  },
  {
    icon: 'style',
    title: 'Dynamic Flashcards',
    description: 'Automatically generate flashcards from your material. Flip, study, and master key terms and concepts effortlessly.',
  },
  {
    icon: 'quiz',
    title: 'Custom Quizzes',
    description: 'Test your knowledge with AI-generated multiple-choice quizzes. Track your scores and identify areas for improvement.',
  },
]

const studyTips = [
  '“Explain a complex topic aloud as if teaching it to someone new—any sticky points highlight what to review next.”',
  '“Break your study material into 25-minute focus sprints, then take a 5-minute recharge break.”',
  '“Alternate subjects during long study sessions to keep your brain fresh and improve retention.”',
]

export default function HomePage() {
  const navigate = useNavigate()
  const { displayName, goals, projectHistory } = useAppState()
  const isIOS = Capacitor.getPlatform() === 'ios'
  const welcomeRef = useScrollAnimation({ triggerOnce: false })
  const reviewRef = useScrollAnimation({ triggerOnce: false })
  const tipRef = useScrollAnimation({ triggerOnce: false })
  const goalsRef = useScrollAnimation({ triggerOnce: false })
  const highlightRef = useScrollAnimation({ triggerOnce: false })

  const firstName = useMemo(() => displayName.split(' ')[0]?.toUpperCase() ?? 'STUDENT', [displayName])
  const activeTip = useMemo(() => studyTips[Math.floor(Math.random() * studyTips.length)], [])

  const recentProjects = projectHistory.slice(0, 4)

  return (
    <div className="home-page">
      <section 
        className={`welcome-card ${isIOS && welcomeRef.isVisible ? 'fade-in' : ''}`}
        ref={isIOS ? welcomeRef.elementRef : null}
      >
        <h2>
          Welcome back, <span>{firstName}!</span>
        </h2>
        <p>Ready to supercharge your learning today?</p>
        <div className="cta-grid">
          <button type="button" onClick={() => navigate('/app/analysis')}>
            <span className="material-symbols-outlined">auto_graph</span>
            Start New Analysis
          </button>
          <button type="button" onClick={() => navigate('/app/math')}>
            <span className="material-symbols-outlined">calculate</span>
            Solve a Math Problem
          </button>
        </div>
      </section>

      <section 
        className={`review-card ${isIOS && reviewRef.isVisible ? 'fade-in' : ''}`}
        ref={isIOS ? reviewRef.elementRef : null}
      >
        <header>
          <h3><span className="subtitle-badge">Jump Back In</span></h3>
          {recentProjects.length > 0 && (
            <button type="button" onClick={() => navigate('/app/history')}>
              View history
            </button>
          )}
        </header>
        {recentProjects.length === 0 ? (
          <div className="empty-state">
            <span className="material-symbols-outlined">folder_off</span>
            <p>No projects yet</p>
            <button type="button" onClick={() => navigate('/app/analysis')}>Start New Analysis</button>
          </div>
        ) : (
          <ul>
            {recentProjects.map((project) => (
              <li key={project.id}>
                <button
                  type="button"
                  onClick={() => navigate('/app/analysis', { state: { projectId: project.id } })}
                >
                  <span className="material-symbols-outlined">description</span>
                  <div>
                    <p>{project.name}</p>
                    <small>{new Date(project.updatedAt).toLocaleString()}</small>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section 
        className={`tip-card ${isIOS && tipRef.isVisible ? 'fade-in' : ''}`}
        ref={isIOS ? tipRef.elementRef : null}
      >
        <h3><span className="subtitle-badge">Study Tip of the Day</span></h3>
        <blockquote>{activeTip}</blockquote>
      </section>

      {goals.length > 0 && (
        <section 
          className={`goals-card ${isIOS && goalsRef.isVisible ? 'fade-in' : ''}`}
          ref={isIOS ? goalsRef.elementRef : null}
        >
          <h3><span className="subtitle-badge">Your Goals</span></h3>
          <ul>
            {goals.map((goal) => (
              <li key={goal.id} className={goal.completed ? 'completed' : ''}>
                <span className="material-symbols-outlined" aria-hidden>
                  {goal.completed ? 'check_circle' : 'radio_button_unchecked'}
                </span>
                {goal.title}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section 
        className={`highlight-section ${isIOS && highlightRef.isVisible ? 'fade-in' : ''}`}
        ref={isIOS ? highlightRef.elementRef : null}
      >
        <h3>Everything you need to accelerate your learning.</h3>
        <div className="highlight-grid">
          {featureHighlights.map((feature, index) => (
            <article 
              key={feature.title}
              style={isIOS ? { animationDelay: `${index * 0.15}s` } : undefined}
            >
              <span className="material-symbols-outlined">{feature.icon}</span>
              <div>
                <h4><span className="subtitle-badge">{feature.title}</span></h4>
                <p>{feature.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
