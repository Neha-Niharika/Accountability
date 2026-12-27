// Type a big goal, get suggested monthly, weekly and daily steps, change what
// you like, then add everything at once. Daily steps become daily goals.
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { createGoal, deleteGoal, getFirestoreErrorMessage } from '../services/goalService'
import { addPlan, addVisionCard, linkVisionCard } from '../services/personalService'
import { toDateKey } from '../utils/dates'
import { MAX_WEEK_STEPS, suggestSteps, suggestTheme } from '../utils/planning'
import BackLink from '../components/BackLink'

const asRows = (texts) => texts.map((text) => ({ text, on: true }))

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
    setDraft({ category, month, weekly: asRows(weekly), daily: asRows(daily) })
  }

  const picked = (rows) => rows.filter((row) => row.on && row.text.trim()).map((row) => row.text.trim())

  function setRow(kind, index, values) {
    setDraft((previous) => ({ ...previous, [kind]: previous[kind].map((row, i) => (i === index ? { ...row, ...values } : row)) }))
  }

  async function handleAdd() {
    if (!title.trim()) return setError('Name your goal first.')
    setSaving(true)
    setError('')
    const goalIds = []
    try {
      for (const step of picked(draft.daily).slice(0, 3)) {
        goalIds.push(
          await createGoal(user.uid, {
            title: step, description: '', category: draft.category, frequency: 'daily',
            startDate: toDateKey(new Date()), endDate: '', status: 'active',
          }),
        )
      }
      const plan = await addPlan(user.uid, {
        title: title.trim(), month: draft.month.trim(), weekly: picked(draft.weekly).slice(0, MAX_WEEK_STEPS), goalIds,
      })
      // The plan is saved by now. Without its picture it still shows on the
      // board, so a failure here mustn't make you add everything again.
      const link = picture?.cardId
        ? linkVisionCard(user.uid, picture.cardId, plan.id)
        : addVisionCard(user.uid, title.trim().slice(0, 60), suggestTheme(title), plan.id)
      await link.catch(() => {})
      navigate(`/plans/${plan.id}`)
    } catch (firestoreError) {
      // Without their plan the daily goals would be doubled by the next try.
      await Promise.all(goalIds.map((id) => deleteGoal(user.uid, id).catch(() => {})))
      setError(getFirestoreErrorMessage(firestoreError))
      setSaving(false)
    }
  }

  const rowsFor = (kind, label) =>
    draft[kind].map((row, index) => (
      <div key={index} className="step-row">
        <input type="checkbox" checked={row.on} aria-label={`Include ${row.text}`} onChange={() => setRow(kind, index, { on: !row.on })} />
        <input value={row.text} aria-label={`${label} step`} maxLength={100} onChange={(event) => setRow(kind, index, { text: event.target.value })} />
      </div>
    ))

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
      </div>

      <div className="column">
      {draft && (
        <div className="card">
          <div className="form-field">
            <label htmlFor="plan-month">This month</label>
            <input id="plan-month" value={draft.month} maxLength={100} onChange={(event) => setDraft({ ...draft, month: event.target.value })} />
          </div>
          <h2>Each week</h2>
          {rowsFor('weekly', 'Weekly')}
          <h2>Each day</h2>
          {rowsFor('daily', 'Daily')}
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
