// The first-run checklist on the Today tab. Each step ticks itself from your
// real data, and the card goes away once all are done or you hide it. A phone
// shows only the next step until you ask for all of them.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckIcon } from './Icons'

function GettingStarted({ uid, hasGoal, hasMinimum, hasTick, hasReward }) {
  const key = `guide-hidden:${uid}`
  const [hidden, setHidden] = useState(() => localStorage.getItem(key) === 'yes')
  const [showAll, setShowAll] = useState(false)

  const steps = [
    { done: hasGoal, to: '/goals/new', title: 'Create your first goal', how: 'Name it and choose daily or weekly.' },
    { done: hasMinimum, to: '/goals?view=list', title: 'Pick your daily minimum', how: 'Edit a daily goal and tick “Part of my daily minimum”.' },
    { done: hasTick, to: '/', title: 'Tick a goal', how: 'Tap the circle beside it on this page.' },
    { done: hasReward, to: '/?view=rewards', title: 'Add a reward', how: 'Something you’d love to earn, with its cost.' },
  ]
  const done = steps.filter((step) => step.done).length
  const next = steps.find((step) => !step.done)

  if (hidden || done === steps.length) return null

  function hide() {
    localStorage.setItem(key, 'yes')
    setHidden(true)
  }

  return (
    <section className={`card getting-started${showAll ? ' getting-started-all' : ''}`} aria-labelledby="getting-started-title">
      <h2 id="getting-started-title">Get started</h2>
      <p className="muted">
        {done} of {steps.length} done
      </p>
      <ol>
        {steps.map((step, index) => (
          <li key={step.title} className={step.done ? 'step-done' : step === next ? 'step-next' : ''}>
            <span className="step-number" aria-hidden="true">
              {step.done ? <CheckIcon size={16} /> : index + 1}
            </span>
            <Link to={step.to}>
              <strong>{step.title}</strong>
              <span className="muted">{step.how}</span>
            </Link>
            {step.done && <span className="visually-hidden">done</span>}
          </li>
        ))}
      </ol>
      <div className="getting-started-actions">
        <button type="button" className="reward-remove getting-started-more" onClick={() => setShowAll(true)}>
          Show all {steps.length} steps
        </button>
        <Link to="/guide" className="btn btn-small btn-secondary">
          How it all works
        </Link>
        <button type="button" className="reward-remove" onClick={hide}>
          Hide this
        </button>
      </div>
    </section>
  )
}

export default GettingStarted
