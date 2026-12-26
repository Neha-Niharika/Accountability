// The tutorial, one step at a time. Opened by itself it shows only what you
// haven't seen; opened from the Account menu it shows everything.
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { markTutorialSeen } from '../services/tutorialService'
import { LATEST_VERSION, stepsAfter } from '../utils/tutorial'

function Guide() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const seen = useLocation().state?.seen ?? 0
  const steps = stepsAfter(seen)
  const [index, setIndex] = useState(0)
  const step = steps[Math.min(index, steps.length - 1)]
  const last = index >= steps.length - 1

  // Seen as soon as it opens, so it never comes back on its own.
  useEffect(() => {
    markTutorialSeen(user.uid, LATEST_VERSION).catch(() => {})
  }, [user.uid])

  return (
    <>
      <div className="page-header tutorial-header">
        <h1>{seen > 0 ? 'What’s new' : 'How it works'}</h1>
        <button type="button" className="link-button" onClick={() => navigate('/')}>
          Skip
        </button>
      </div>

      <section className="card tutorial" aria-live="polite">
        <p className="muted">
          Step {index + 1} of {steps.length}
        </p>
        <progress className="counter-progress" value={index + 1} max={steps.length} aria-label="Tutorial progress" />
        <h2>{step.title}</h2>
        <p className="tutorial-text">{step.text}</p>
        {step.link && (
          <Link to={step.link[0]} className="btn btn-small btn-secondary">
            {step.link[1]}
          </Link>
        )}
      </section>

      <div className="tutorial-actions">
        <button type="button" className="btn btn-secondary" onClick={() => setIndex(index - 1)} disabled={index === 0}>
          Back
        </button>
        <button type="button" className="btn btn-primary" onClick={() => (last ? navigate('/') : setIndex(index + 1))}>
          {last ? 'Done' : 'Next'}
        </button>
      </div>
    </>
  )
}

export default Guide
