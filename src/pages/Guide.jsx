// The tutorial, one step at a time. Opened by itself it shows only what you
// haven't seen; opened from the Me page it shows everything.
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useTutorial } from '../hooks/useTutorial'
import { markTutorialSeen } from '../services/tutorialService'
import { LATEST_VERSION, stepsAfter } from '../utils/tutorial'

function Guide() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { tutorial, setTutorial } = useTutorial()
  const { seen = 0, index: startAt, message } = useLocation().state ?? {}
  const steps = stepsAfter(seen)
  // Back from trying a step: the next one, or with the browser's Back the same one.
  const [index, setIndex] = useState(startAt ?? tutorial?.index ?? 0)
  const step = steps[Math.min(index, steps.length - 1)]
  const last = index >= steps.length - 1

  // Seen as soon as it opens, so it never comes back on its own.
  useEffect(() => {
    markTutorialSeen(user.uid, LATEST_VERSION).catch(() => {})
    setTutorial(null)
  }, [user.uid, setTutorial])

  return (
    <>
      <div className="page-header tutorial-header">
        <h1>{seen > 0 ? 'What’s new' : 'How it works'}</h1>
        <button type="button" className="link-button" onClick={() => navigate('/')}>
          Skip
        </button>
      </div>

      {message && index === startAt && <p className="status status-success page-status">{message} On to the next step.</p>}

      <section className="card tutorial" aria-live="polite">
        <p className="muted">
          Step {index + 1} of {steps.length}
        </p>
        <progress className="counter-progress" value={index + 1} max={steps.length} aria-label="Tutorial progress" />
        <h2>{step.title}</h2>
        <p className="tutorial-text">{step.text}</p>
        {step.link && (
          <Link
            to={step.link[0]}
            className="btn btn-small btn-secondary"
            onClick={() => !last && setTutorial({ seen, index, total: steps.length })}
          >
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
