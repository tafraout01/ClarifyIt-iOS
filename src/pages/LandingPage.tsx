import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Capacitor } from '@capacitor/core'
import { supabase } from '../lib/supabase'
import AppStoreBanner from '../components/AppStoreBanner'
import { useScrollAnimation } from '../hooks/useScrollAnimation'
import heroLogo from '../assets/icon-512x512.png'
import badgeLogo from '../assets/icon-512x512.png'
import '../styles/landing.css'

const featureIcons = [
  { icon: 'description', label: 'Documents' },
  { icon: 'calculate', label: 'Math Problems' },
  { icon: 'image', label: 'Images' },
  { icon: 'graphic_eq', label: 'Audio' },
  { icon: 'forum', label: 'AI Chat' },
  { icon: 'style', label: 'Flashcards' },
  { icon: 'quiz', label: 'Quizzes' },
]

const highlightCards = [
  {
    icon: 'auto_awesome',
    title: 'Instant AI Analysis',
    description:
      'Upload your notes, PDFs, images, or audio lectures. Our AI transcribes audio to text, reads documents, and distills everything into concise summaries and key points in seconds.',
  },
  {
    icon: 'calculate',
    title: 'Step-by-Step Math Solver',
    description:
      'From algebra to calculus, get clear, step-by-step solutions for any math problem. Just type it in or snap a photo to learn the concepts, not just the answers.',
  },
  {
    icon: 'forum',
    title: 'AI Chat Assistant',
    description:
      'Chat with your documents. Ask questions, get clarifications, and dive deeper into the material with an intelligent study partner.',
  },
  {
    icon: 'style',
    title: 'Dynamic Flashcards',
    description:
      'Automatically generate flashcards from your material. Flip, study, and master key terms and concepts effortlessly.',
  },
  {
    icon: 'quiz',
    title: 'Custom Quizzes',
    description:
      'Test your knowledge with AI-generated multiple-choice quizzes. Track your scores and identify areas for improvement.',
  },
  {
    icon: 'track_changes',
    title: 'Study Goals & Progress',
    description:
      'Set weekly study goals and track your progress. Stay motivated with visual progress indicators and celebrate your achievements as you complete each goal.',
  },
  {
    icon: 'schedule',
    title: 'AI Study Schedules',
    description:
      'Get personalized study plans tailored to your projects and deadlines. Our AI creates optimized schedules that help you stay organized and focused.',
  },
  {
    icon: 'history',
    title: 'Project History',
    description:
      'Save all your analyses and access them anytime. Review past summaries, flashcards, and quizzes to reinforce your learning and track your growth.',
  },
  {
    icon: 'timer',
    title: 'Automatic Time Tracking',
    description:
      'Effortlessly track your study time across subjects. See how much time you spend on each topic and identify patterns to optimize your learning routine.',
  },
]

export default function LandingPage() {
  const navigate = useNavigate()
  const isIOS = Capacitor.getPlatform() === 'ios'
  const featureGridRef = useScrollAnimation({ triggerOnce: false })
  const mathHighlightRef = useScrollAnimation({ triggerOnce: false })
  const highlightsRef = useScrollAnimation({ triggerOnce: false })

  useEffect(() => {
    let mounted = true
    async function checkSession() {
      const { data } = await supabase.auth.getSession()
      if (mounted && data.session) {
        navigate('/dashboard', { replace: true })
      }
    }
    checkSession()
    return () => {
      mounted = false
    }
  }, [navigate])

  const isWeb = !Capacitor.isNativePlatform()

  return (
    <div className={`landing-page ${isWeb ? 'web-only' : ''} ${isIOS ? 'ios-only' : ''}`}>
      <div className="landing-logo-top">
        <img 
          src={heroLogo} 
          alt="ClarifyIt" 
          className="landing-logo-main"
        />
      </div>
      <header className="landing-header">
        <nav className="landing-nav">
          <Link to="/login" className="nav-link">
            Log In
          </Link>
          <Link to="/login?mode=signup" className="nav-button">
            Sign Up Free
          </Link>
        </nav>
      </header>

      <main className="landing-main">
        <AppStoreBanner />
        <section className="hero">
          <h1>Master Any Subject, Instantly.</h1>
          <p>
            Transform complex documents, data, and audio into clear summaries, interactive learning tools, and an AI
            assistant. From technical reports to historical texts, achieve understanding faster.
          </p>
          <div className="hero-cta">
            <Link to="/login?mode=signup" className="primary-cta">
              Get Started for Free
            </Link>
            <div className="badge">
              <img 
                src={badgeLogo} 
                alt="ClarifyIt" 
                className="badge-logo"
              />
              <span>The ultimate grade-boosting tool for students.</span>
            </div>
          </div>
          <p className="hero-supported">Now supporting English, Spanish, Arabic, and French.</p>
        </section>

        <section 
          className={`feature-grid-section ${isIOS && featureGridRef.isVisible ? 'fade-in' : ''}`}
          ref={isIOS ? featureGridRef.elementRef : null}
        >
          <h2>Supports All Your Study Materials</h2>
          <div className="feature-grid">
            {featureIcons.map((item, index) => (
              <div 
                key={item.label} 
                className="feature-card"
                style={isIOS ? { animationDelay: `${index * 0.15}s` } : undefined}
              >
                <span className="material-symbols-outlined">{item.icon}</span>
                <p>{item.label}</p>
              </div>
            ))}
          </div>
        </section>

        <section 
          className={`math-highlight ${isIOS && mathHighlightRef.isVisible ? 'fade-in' : ''}`}
          ref={isIOS ? mathHighlightRef.elementRef : null}
        >
          <div className="math-copy">
            <h3><span className="subtitle-badge">The Step-by-Step Math Solver</span></h3>
            <p>
              Stuck on a tricky problem? Just type it out or snap a picture. Our AI doesn&apos;t just give you the answer—it
              teaches you how to solve it with detailed, step-by-step explanations.
            </p>
            <ul>
              <li>Algebra, Calculus, Geometry &amp; more</li>
              <li>Photo and text input</li>
              <li>AI-generated practice problems</li>
            </ul>
          </div>
          <div className="math-card">
            <h4><span className="subtitle-badge">Step-by-Step Solution</span></h4>
            <ol>
              <li>Isolate the variable term</li>
              <li>Solve for x</li>
            </ol>
          </div>
        </section>

        <section 
          className={`highlights ${isIOS && highlightsRef.isVisible ? 'fade-in' : ''}`}
          ref={isIOS ? highlightsRef.elementRef : null}
        >
          <h3>Everything you need to accelerate your learning.</h3>
          <div className="highlight-list">
            {highlightCards.map((card, index) => (
              <div 
                key={card.title} 
                className="highlight-card"
                style={isIOS ? { animationDelay: `${index * 0.15}s` } : undefined}
              >
                <span className="material-symbols-outlined">{card.icon}</span>
                <div>
                  <h4><span className="subtitle-badge">{card.title}</span></h4>
                  <p>{card.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        {isWeb && (
          <Link to="/login?mode=signup" className="footer-cta">
            Get Started for Free
          </Link>
        )}
        <p>© {new Date().getFullYear()} ClarifyIt. All rights reserved.</p>
        <nav>
          <Link to="/terms">Terms of Service</Link>
          <Link to="/privacy">Privacy Policy</Link>
          <a href="mailto:info@clarifyit.app">Contact Us</a>
        </nav>
      </footer>
    </div>
  )
}

