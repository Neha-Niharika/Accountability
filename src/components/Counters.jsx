// The counter goals on the Today tab: a glass of water, plus any you add.
import { useState } from 'react'
import { useCounters } from '../hooks/useCounters'
import { amountText, COUNTERS, countOn, listCounters, newCounter, PERIOD_LABELS, periodTotal, WATER_ID } from '../utils/counters'
import LoadError from './LoadError'

function Glass({ full }) {
  const height = Math.round(68 * full)
  return (
    <svg width="48" height="64" viewBox="0 0 64 84" aria-hidden="true">
      <clipPath id="cup">
        <path d="M9 6h46l-6 72H15z" />
      </clipPath>
      <g clipPath="url(#cup)">
        <rect width="64" height="84" className="glass-empty" />
        <rect className="glass-water" x="0" y={78 - height} width="64" height={height + 6} />
      </g>
      <path d="M9 6h46l-6 72H15z" className="glass-outline" />
    </svg>
  )
}

function Counters({ uid, todayKey, onReached }) {
  const { saved, loading, error, actionError, setDay, remove } = useCounters(uid)
  const [adding, setAdding] = useState(false)

  if (loading) return <p className="page-loading">Loading your counters…</p>
  if (error) return <LoadError message={error} />

  const shown = listCounters(saved, todayKey)
  const unused = COUNTERS.filter((template) => !shown.some((counter) => counter.id === template.id))

  function tap(counter, direction) {
    const before = periodTotal(counter, todayKey)
    const amount = Math.max(0, countOn(counter, todayKey) + direction * counter.step)
    setDay(counter, todayKey, amount)
    if (direction > 0 && before < counter.target && before + counter.step >= counter.target) onReached()
  }

  function add(template) {
    setAdding(false)
    setDay(newCounter(template, todayKey), todayKey, 0)
  }

  function handleRemove(counter) {
    if (window.confirm(`Remove "${counter.name}"? Its history is lost.`)) remove(counter)
  }

  return (
    <section className="counters">
      <h2 className="section-title">Daily goals you count</h2>
      {actionError && <p className="status status-error">{actionError}</p>}
      {shown.map((counter) => {
        const count = periodTotal(counter, todayKey)
        const full = Math.min(1, count / counter.target)
        return (
          <div key={counter.id} className="card counter-row">
            <button
              type="button"
              className="counter-add"
              onClick={() => tap(counter, 1)}
              aria-label={`Add ${counter.step} ${counter.unit} to ${counter.name}`}
            >
              {counter.id === WATER_ID ? <Glass full={full} /> : counter.mark}
            </button>
            <div className="counter-text">
              <strong>{counter.name}</strong>
              <span className="muted">
                {amountText(counter, count)} {PERIOD_LABELS[counter.period]}
                {full === 1 && ' · done'}
              </span>
              <progress value={full} max="1" aria-label={counter.name} />
              {counter.id !== WATER_ID && (
                <button type="button" className="reward-remove" onClick={() => handleRemove(counter)}>
                  Remove
                </button>
              )}
            </div>
            <div className="counter-steps">
              <button
                type="button"
                className="counter-step"
                onClick={() => tap(counter, -1)}
                disabled={countOn(counter, todayKey) === 0}
                aria-label={`Take ${counter.step} ${counter.unit} off ${counter.name}`}
              >
                −
              </button>
              <button
                type="button"
                className="counter-step counter-step-add"
                onClick={() => tap(counter, 1)}
                aria-label={`Add ${counter.step} ${counter.unit} to ${counter.name}`}
              >
                +
              </button>
            </div>
          </div>
        )
      })}

      {unused.length > 0 && (
        <button type="button" className="btn btn-secondary btn-block" onClick={() => setAdding(!adding)} aria-expanded={adding}>
          Add a counter goal
        </button>
      )}
      {adding &&
        unused.map((template) => (
          <button key={template.id} type="button" className="card counter-choice" onClick={() => add(template)}>
            <span aria-hidden="true">{template.mark}</span>
            <span>
              {template.name}
              <span className="muted">
                {amountText(template, 0).replace(/^.*? of /, '')} {PERIOD_LABELS[template.period]}
              </span>
            </span>
          </button>
        ))}
    </section>
  )
}

export default Counters
