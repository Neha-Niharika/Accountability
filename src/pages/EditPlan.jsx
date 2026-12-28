// Change the steps of a big goal: add some, reword them, change how often, or take
// some out. Each step is a goal of its own, so taking one out asks what to do with it.
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import BackLink from '../components/BackLink'
import LoadError from '../components/LoadError'
import PlanSteps from '../components/PlanSteps'
import { useAuth } from '../hooks/useAuth'
import { useLoad } from '../hooks/useLoad'
import { createSteps, deleteGoal, getFirestoreErrorMessage, getGoals, undoSteps, updateGoal } from '../services/goalService'
import { getPlans, savePlan } from '../services/personalService'
import { toFormValues } from '../utils/goalForm'
import { MAX_STEPS, pickedSteps, STEP_KINDS, stepsOf, suggestSteps } from '../utils/planning'

const quoted = (names) => names.map((name) => `“${name}”`).join(', ')

function EditPlan() {
  const { planId } = useParams()
  const { user } = useAuth()
  const { data, loading, error } = useLoad(
    `edit-plan|${user.uid}|${planId}`,
    async () => {
      const [plans, goals] = await Promise.all([getPlans(user.uid), getGoals(user.uid)])
      const plan = plans.find(({ id }) => id === planId)
      return { plan, steps: plan ? stepsOf(plan, goals) : [] }
    },
    { plan: null, steps: [] },
  )

  if (loading) return <p className="page-loading">Loading your steps…</p>
  if (error) return <LoadError message={error} />
  if (!data.plan) return <LoadError message="This plan no longer exists." />
  return <EditPlanForm uid={user.uid} plan={data.plan} steps={data.steps} />
}

function EditPlanForm({ uid, plan, steps }) {
  const navigate = useNavigate()
  const [month, setMonth] = useState(plan.month)
  const [rows, setRows] = useState(() =>
    Object.fromEntries(
      Object.keys(STEP_KINDS).map((kind) => [
        kind,
        steps
          .filter((goal) => goal.frequency === kind && goal.status === 'active')
          .map((goal) => ({ text: goal.title, times: goal.timesPerWeek ?? 1, on: true, goal })),
      ]),
    ),
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  // These can't be changed here, but they still belong to the big goal.
  const finished = steps.filter((goal) => goal.status !== 'active')

  async function handleSave() {
    const existing = Object.values(rows).flat().filter((row) => row.goal)
    if (existing.some((row) => row.on && !row.text.trim())) return setError('Give each step a name, or untick it to take it out.')
    const out = existing.filter((row) => !row.on).map((row) => row.goal)
    const kept = plan.goalIds.filter((id) => steps.some((goal) => goal.id === id && !out.includes(goal)))
    const picked = pickedSteps(rows)
    const added = picked.filter((step) => !step.goal)
    if (kept.length + added.length > MAX_STEPS) {
      return setError(`A big goal holds up to ${MAX_STEPS} steps, finished ones too. Delete some in your list of goals first.`)
    }
    const withHistory =
      out.length > 0 &&
      window.confirm(`Also delete ${quoted(out.map((goal) => goal.title))} and what you ticked so far? Cancel keeps ${out.length === 1 ? 'it' : 'them'} in your list of goals.`)
    setSaving(true)
    setError('')
    let made = []
    try {
      // New steps come last: if something fails, trying again must not make them twice.
      for (const { goal, text, times } of picked.filter((step) => step.goal)) {
        if (text === goal.title && times === (goal.timesPerWeek ?? 1)) continue
        await updateGoal(uid, goal.id, { ...toFormValues(goal), title: text, timesPerWeek: times })
      }
      if (withHistory) for (const goal of out) await deleteGoal(uid, goal.id)
      made = await createSteps(uid, added, steps[0]?.category ?? suggestSteps(plan.title).category)
      await savePlan(uid, plan.id, { month: month.trim(), goalIds: [...made, ...kept] })
      navigate(`/plans/${plan.id}`)
    } catch (firestoreError) {
      await undoSteps(uid, made)
      setError(getFirestoreErrorMessage(firestoreError))
      setSaving(false)
    }
  }

  return (
    <div className="narrow new-plan">
      <BackLink to={`/plans/${plan.id}`} label={plan.title} />
      <div className="page-header">
        <h1>Edit steps</h1>
      </div>
      <div className="columns">
      <div className="column">
        <div className="card">
          <div className="form-field">
            <label htmlFor="plan-month">This month</label>
            <input id="plan-month" value={month} maxLength={100} onChange={(event) => setMonth(event.target.value)} />
          </div>
        </div>
        <p className="muted step-note">
          Untick a step to take it out.
          {plan.weekly.length > 0 && ` ${quoted(plan.weekly)} can’t be changed here: from an older version, they are not goals of their own.`}
          {finished.length > 0 && ` Finished steps still count: ${quoted(finished.map((goal) => goal.title))}.`}
        </p>
      </div>

      <div className="column">
        <div className="card">
          <PlanSteps rows={rows} onChange={setRows} />
          {error && <p className="status status-error">{error}</p>}
          <button type="button" className="btn btn-primary btn-block" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save steps'}
          </button>
        </div>
      </div>
      </div>
    </div>
  )
}

export default EditPlan
