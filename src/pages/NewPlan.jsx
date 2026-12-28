// Type a big goal, get suggested monthly, weekly, daily and one-time steps, change
// them or add your own, then add everything at once. Each step becomes a goal.
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import BackLink from '../components/BackLink'
import PlanSteps from '../components/PlanSteps'
import { useAuth } from '../hooks/useAuth'
import { useTutorial } from '../hooks/useTutorial'
import { createSteps, getFirestoreErrorMessage, undoSteps } from '../services/goalService'
import { addPlan, addVisionCard, linkVisionCard } from '../services/personalService'
import { pickedSteps, STEP_KINDS, stepRows, suggestSteps, suggestTheme } from '../utils/planning'

function NewPlan() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const tutorial = useTutorial()
  // Set when you came from "Make a plan" on a picture.
  const picture = useLocation().state
  const [title, setTitle] = useState(picture?.title ?? '')
  const [draft, setDraft] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function suggest(event) {
    event.preventDefault()
    if (!title.trim()) return
    const { category, month, steps } = suggestSteps(title)
    const rows = Object.fromEntries(
      Object.entries(STEP_KINDS).map(([kind, { max }]) => [kind, stepRows(steps[kind], draft?.rows[kind] ?? [], max)]),
    )
    setDraft({ category, month, rows })
  }

  async function handleAdd() {
    if (!title.trim()) return setError('Name your goal first.')
    setSaving(true)
    setError('')
    let goalIds = []
    try {
      goalIds = await createSteps(user.uid, pickedSteps(draft.rows), draft.category)
      const plan = await addPlan(user.uid, { title: title.trim(), month: draft.month.trim(), goalIds })
      // The plan is saved by now. Without its picture it still shows on the
      // board, so a failure here mustn't make you add everything again.
      const link = picture?.cardId
        ? linkVisionCard(user.uid, picture.cardId, plan.id)
        : addVisionCard(user.uid, title.trim().slice(0, 60), suggestTheme(title), plan.id)
      await link.catch(() => {})
      if (!tutorial.goOn('Big goal added.')) navigate(`/plans/${plan.id}`)
    } catch (firestoreError) {
      await undoSteps(user.uid, goalIds)
      setError(getFirestoreErrorMessage(firestoreError))
      setSaving(false)
    }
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
          <PlanSteps rows={draft.rows} onChange={(rows) => setDraft({ ...draft, rows })} />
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
