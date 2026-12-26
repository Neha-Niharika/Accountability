// The evening check-in: say what you achieved and what you missed. "Achieved"
// ticks the goal for today, "Missed" clears it. Nothing is chosen for you.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import LoadError from '../components/LoadError'
import { useAuth } from '../hooks/useAuth'
import { useGoals } from '../hooks/useGoals'
import { useProgressRange } from '../hooks/useProgressRange'
import { useToday } from '../hooks/useToday'
import { getFirestoreErrorMessage } from '../services/goalService'
import { markGoalDone, undoGoalDone } from '../services/progressService'
import { saveCheckin } from '../services/reviewService'
import { startOfWeek, toDateKey } from '../utils/dates'
import { isLessonComplete, MISSED_REASONS } from '../utils/lessons'
import { isDoneForPeriod, isGoalDueOn } from '../utils/progress'
import { MAX_NOTE_LENGTH } from '../utils/validation'

function CheckIn() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const today = useToday()
  const todayKey = toDateKey(today)
  const weekStartKey = toDateKey(startOfWeek(today))
  const { goals, loading, error } = useGoals(user.uid)
  const due = goals.filter((goal) => isGoalDueOn(goal, todayKey))
  const progress = useProgressRange(
    user.uid,
    due.map((goal) => goal.id),
    weekStartKey,
    todayKey,
  )
  const [answers, setAnswers] = useState({})
  const [note, setNote] = useState('')
  // For missed goals: goal id -> { reason, next }.
  const [lessons, setLessons] = useState({})
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  if (loading || progress.loading) return <p className="page-loading">Loading today…</p>
  if (error || progress.error) return <LoadError message={error || progress.error} />

  const datesFor = (goal) => progress.doneDatesByGoal.get(goal.id) ?? new Set()
  // A weekly goal already met on another day has nothing to ask about.
  const asked = due.filter(
    (goal) => datesFor(goal).has(todayKey) || !isDoneForPeriod(goal, datesFor(goal), todayKey, weekStartKey),
  )
  // Already ticked counts as answered.
  const answerFor = (goal) => answers[goal.id] ?? (datesFor(goal).has(todayKey) ? true : undefined)

  async function handleSave(event) {
    event.preventDefault()
    if (asked.some((goal) => answerFor(goal) === undefined)) {
      setFormError('Answer each goal first.')
      return
    }
    const missed = asked.filter((goal) => !answerFor(goal))
    if (!missed.every((goal) => isLessonComplete(lessons[goal.id]))) {
      setFormError('For each missed one, pick a reason and write what you’ll do differently.')
      return
    }
    setFormError('')
    setSaving(true)
    try {
      for (const goal of asked) {
        const ticked = datesFor(goal).has(todayKey)
        if (answerFor(goal) && !ticked) await markGoalDone(user.uid, goal.id, todayKey)
        if (!answerFor(goal) && ticked) await undoGoalDone(user.uid, goal.id, todayKey)
        // Keep our copy in step, so a retry after a failure doesn't repeat a write.
        progress.updateDoneDates(goal.id, (dates) => {
          const next = new Set(dates)
          if (answerFor(goal)) next.add(todayKey)
          else next.delete(todayKey)
          return next
        })
      }
      await saveCheckin(user.uid, todayKey, {
        note,
        done: asked.length - missed.length,
        missed: missed.length,
        lessons: missed.map((goal) => ({
          title: goal.title,
          reason: lessons[goal.id].reason,
          next: lessons[goal.id].next.trim(),
        })),
      })
      navigate('/')
    } catch (firestoreError) {
      setFormError(getFirestoreErrorMessage(firestoreError))
      setSaving(false)
    }
  }

  function setLesson(goalId, field, value) {
    setLessons((previous) => ({ ...previous, [goalId]: { ...previous[goalId], [field]: value } }))
  }

  return (
    <>
      <div className="page-header">
        <h1>How did today go?</h1>
      </div>
      <form onSubmit={handleSave} noValidate>
        {asked.length === 0 && <p className="muted">Nothing was due today. You can still leave a note.</p>}
        {asked.map((goal) => (
          <div key={goal.id}>
            <fieldset className="card checkin-row">
              <legend className="visually-hidden">{goal.title}</legend>
              <span aria-hidden="true">{goal.title}</span>
              {[
                [true, 'Achieved'],
                [false, 'Missed'],
              ].map(([value, label]) => (
                <button
                  key={label}
                  type="button"
                  className={`btn btn-small ${answerFor(goal) === value ? 'btn-chosen' : 'btn-secondary'}`}
                  aria-pressed={answerFor(goal) === value}
                  onClick={() => setAnswers((previous) => ({ ...previous, [goal.id]: value }))}
                >
                  {label}
                </button>
              ))}
            </fieldset>
            {answerFor(goal) === false && (
              <div className="checkin-why">
                <div className="form-field">
                  <label htmlFor={`reason-${goal.id}`}>Why did you miss it?</label>
                  <select
                    id={`reason-${goal.id}`}
                    value={lessons[goal.id]?.reason ?? ''}
                    onChange={(event) => setLesson(goal.id, 'reason', event.target.value)}
                  >
                    <option value="">Pick a reason</option>
                    {MISSED_REASONS.map((reason) => (
                      <option key={reason}>{reason}</option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor={`next-${goal.id}`}>What can you do differently?</label>
                  <input
                    id={`next-${goal.id}`}
                    value={lessons[goal.id]?.next ?? ''}
                    maxLength={MAX_NOTE_LENGTH}
                    onChange={(event) => setLesson(goal.id, 'next', event.target.value)}
                  />
                </div>
              </div>
            )}
          </div>
        ))}
        <div className="form-field">
          <label htmlFor="checkin-note">What got in the way, or what else went well? (optional)</label>
          <input id="checkin-note" value={note} maxLength={MAX_NOTE_LENGTH} onChange={(event) => setNote(event.target.value)} />
        </div>
        {formError && (
          <p className="status status-error" role="alert">
            {formError}
          </p>
        )}
        <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
          {saving ? 'Saving…' : 'Save my day'}
        </button>
      </form>
    </>
  )
}

export default CheckIn
