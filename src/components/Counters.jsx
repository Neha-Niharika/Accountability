// The counter goals on the Today tab: a glass of water, plus any you add.
import { useState } from 'react'
import { useLoad } from '../hooks/useLoad'
import { deleteCounter, getCounters, saveCounter } from '../services/counterService'
import { getFirestoreErrorMessage } from '../services/goalService'
import { amountText, COUNTERS, countNow, PERIOD_LABELS, periodKeyFor, WATER_ID } from '../utils/counters'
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

function Counters({ uid, todayKey, weekStartKey, onReached }) {
  const { data: saved, setData: setSaved, loading, error } = useLoad(`counters|${uid}`, () => getCounters(uid), [])
  const [adding, setAdding] = useState(false)
  const [actionError, setActionError] = useState('')

  if (loading) return <p className="page-loading">Loading your counters…</p>
  if (error) return <LoadError message={error} />

  const savedById = new Map(saved.map((counter) => [counter.id, counter]))
  // Water is always there, even before its first glass.
  const shown = COUNTERS.filter((template) => template.id === WATER_ID || savedById.has(template.id)).map(
    (template) => savedById.get(template.id) ?? { ...template, periodKey: todayKey, count: 0 },
  )
  const unused = COUNTERS.filter((template) => !shown.some((counter) => counter.id === template.id))

  const put = (counter) => setSaved((previous) => [...previous.filter((other) => other.id !== counter.id), counter])
  const drop = (id) => setSaved((previous) => previous.filter((other) => other.id !== id))

  // Shown at once and saved behind; put back if saving fails.
  async function write(counter) {
    const before = savedById.get(counter.id)
    setActionError('')
    put(counter)
    try {
      await saveCounter(uid, counter)
    } catch (firestoreError) {
      if (before) put(before)
      else drop(counter.id)
      setActionError(getFirestoreErrorMessage(firestoreError))
    }
  }

  function tap(counter, direction) {
    const count = countNow(counter, todayKey, weekStartKey)
    const next = Math.max(0, count + direction * counter.step)
    write({ ...counter, periodKey: periodKeyFor(counter.period, todayKey, weekStartKey), count: next })
    if (count < counter.target && next >= counter.target) onReached()
  }

  function add(template) {
    setAdding(false)
    write({ ...template, periodKey: periodKeyFor(template.period, todayKey, weekStartKey), count: 0 })
  }

  async function remove(counter) {
    if (!window.confirm(`Remove "${counter.name}"? Its count is lost.`)) return
    setActionError('')
    try {
      await deleteCounter(uid, counter.id)
      drop(counter.id)
    } catch (firestoreError) {
      setActionError(getFirestoreErrorMessage(firestoreError))
    }
  }

  return (
    <section className="counters">
      <h2 className="section-title">Counter goals</h2>
      {actionError && <p className="status status-error">{actionError}</p>}
      {shown.map((counter) => {
        const count = countNow(counter, todayKey, weekStartKey)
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
                <button type="button" className="reward-remove" onClick={() => remove(counter)}>
                  Remove
                </button>
              )}
            </div>
            <button
              type="button"
              className="btn btn-small btn-secondary"
              onClick={() => tap(counter, -1)}
              disabled={count === 0}
              aria-label={`Take ${counter.step} ${counter.unit} off ${counter.name}`}
            >
              −
            </button>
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
