// Type a big goal, get suggested monthly, weekly and daily steps, change them or
// add your own, then add everything at once. Each step becomes a goal.
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { createGoal, deleteGoal, getFirestoreErrorMessage } from '../services/goalService'
import { addPlan, addVisionCard, linkVisionCard } from '../services/personalService'
import { toDateKey } from '../utils/dates'
import { MAX_DAY_STEPS, MAX_WEEK_STEPS, stepRows, suggestSteps, suggestTheme } from '../utils/planning'
import BackLink from '../components/BackLink'

function NewPlan() {
  const { user } = useAuth()
  const navigate = useNavigate()
  // Set when you came from "Make a plan" on a picture.
  const picture = useLocation().state
  const [title, setTitle] = useState(picture?.title ?? '')
  const [draft, setDraft] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function suggest(event) {
    event.preventDefault()
    if (!title.trim()) return
    const { category, month, weekly, daily } = suggestSteps(title)
    setDraft({
      category,
      month,
      weekly: stepRows(weekly, draft?.weekly ?? [], MAX_WEEK_STEPS),
      daily: stepRows(daily, draft?.daily ?? [], MAX_DAY_STEPS),
    })
  }

  const picked = (rows) => rows.filter((row) => row.on && row.text.trim()).map((row) => row.text.trim())

  // The empty row at the end joins the draft when you type in it.
  function setRow(kind, index, values) {
    setDraft((previous) => {
      const rows = [...previous[kind]]
      rows[index] = { ...(rows[index] ?? { on: true, own: true }), ...values }
      // Cleared again, it goes back to being the empty row.
      while (rows.at(-1)?.own && !rows.at(-1).text) rows.pop()
      return { ...previous, [kind]: rows }
    })
  }

  async function handleAdd() {
    if (!title.trim()) return setError('Name your goal first.')
    setSaving(true)
    setError('')
    // Lists show the newest goal first, so the last step is made first: then daily
    // steps lead, followed by the weekly ones, each in the order you see here.
    const steps = [
      ...picked(draft.daily).slice(0, MAX_DAY_STEPS).map((text) => ({ text, frequency: 'daily' })),
      ...picked(draft.weekly).slice(0, MAX_WEEK_STEPS).map((text) => ({ text, frequency: 'weekly' })),
    ].reverse()
    const goalIds = []
    try {
      for (const { text, frequency } of steps) {
        goalIds.push(
          await createGoal(user.uid, {
            title: text, description: '', category: draft.category, frequency, timesPerWeek: 1,
            startDate: toDateKey(new Date()), endDate: '', status: 'active',
          }),
        )
      }
      const plan = await addPlan(user.uid, { title: title.trim(), month: draft.month.trim(), goalIds })
      // The plan is saved by now. Without its picture it still shows on the
      // board, so a failure here mustn't make you add everything again.
      const link = picture?.cardId
        ? linkVisionCard(user.uid, picture.cardId, plan.id)
        : addVisionCard(user.uid, title.trim().slice(0, 60), suggestTheme(title), plan.id)
      await link.catch(() => {})
      navigate(`/plans/${plan.id}`)
    } catch (firestoreError) {
      // Without their plan the goals would be doubled by the next try.
      await Promise.all(goalIds.map((id) => deleteGoal(user.uid, id).catch(() => {})))
      setError(getFirestoreErrorMessage(firestoreError))
      setSaving(false)
    }
  }

  // The steps of one kind. While there is room, an empty row waits at the end:
  // typing in it makes it a step of your own, with a new empty row below.
  function stepsFor(kind, heading, max) {
    const full = draft[kind].filter((row) => row.on).length >= max
    const rows = full ? draft[kind] : [...draft[kind], { text: '', on: false, empty: true }]
    return (
      <>
        <h2>
          {heading} <span className="muted">up to {max}</span>
        </h2>
        {rows.map((row, index) => (
          <div key={index} className={`step-row${row.empty ? ' step-empty' : ''}`}>
            <input
              type="checkbox"
              checked={row.on}
              disabled={full && !row.on}
              aria-label={`Include ${row.text || 'this step'}`}
              onChange={() => setRow(kind, index, { on: !row.on })}
            />
            <input
              value={row.text}
              aria-label={row.empty ? `Add a ${kind} step` : `Your ${kind} step`}
              placeholder={row.empty ? `+ Add a ${kind} step` : `Your ${kind} step`}
              maxLength={100}
              onChange={(event) => setRow(kind, index, { text: event.target.value })}
            />
          </div>
        ))}
      </>
    )
  }

  return (
    <div className="narrow new-plan">
      <BackLink to="/goals" label="My goals" />
      <div className="page-header">
        <h1>New goal with a plan</h1>
      </div>
      <div className="columns">
      <div className="column">
      <form className="card" onSubmit={suggest}>
        <div className="form-field">
          <label htmlFor="plan-title">Your goal</label>
          <input id="plan-title" value={title} maxLength={100} placeholder="Get a new job, learn Kannada" onChange={(event) => setTitle(event.target.value)} />
        </div>
        <button type="submit" className="btn btn-secondary btn-block" disabled={!title.trim()}>
          Suggest my steps
        </button>
      </form>
      {draft && (
        <div className="card">
          <div className="form-field">
            <label htmlFor="plan-month">This month</label>
            <input id="plan-month" value={draft.month} maxLength={100} onChange={(event) => setDraft({ ...draft, month: event.target.value })} />
          </div>
        </div>
      )}
      </div>

      <div className="column">
      {draft && (
        <div className="card">
          {stepsFor('weekly', 'Each week', MAX_WEEK_STEPS)}
          {stepsFor('daily', 'Each day', MAX_DAY_STEPS)}
          {error && <p className="status status-error">{error}</p>}
          <button type="button" className="btn btn-primary btn-block" onClick={handleAdd} disabled={saving}>
            {saving ? 'Adding…' : 'Add all together'}
          </button>
        </div>
      )}
      </div>
      </div>
    </div>
  )
}

export default NewPlan
