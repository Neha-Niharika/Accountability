// The evening check-in: say what you achieved and what you missed. "Achieved"
// ticks the goal for today, "Missed" clears it. Nothing is chosen for you the
// first time; opening it again shows what you saved.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import LoadError from '../components/LoadError'
import { useAuth } from '../hooks/useAuth'
import { useCounters } from '../hooks/useCounters'
import { useGoals } from '../hooks/useGoals'
import { useLoad } from '../hooks/useLoad'
import { useProgressRange } from '../hooks/useProgressRange'
import { useToday } from '../hooks/useToday'
import { getFirestoreErrorMessage } from '../services/goalService'
import { markGoalDone, undoGoalDone } from '../services/progressService'
import { getCheckin, saveCheckin } from '../services/reviewService'
import { amountText, isMetOn, listCounters, countOn } from '../utils/counters'
import { startOfWeek, toDateKey } from '../utils/dates'
import { isLessonComplete, MISSED_REASONS } from '../utils/lessons'
import { isGoalDueOn, isNeededToday } from '../utils/progress'
import { MAX_NOTE_LENGTH } from '../utils/validation'
import BackLink from '../components/BackLink'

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
  const counters = useCounters(user.uid)
  const saved = useLoad(`checkin|${user.uid}|${todayKey}`, () => getCheckin(user.uid, todayKey), null)
  const [answers, setAnswers] = useState({})
  // Null until you type, so the saved note shows.
  const [typedNote, setNote] = useState(null)
  // For missed goals: goal id -> { reason, next }.
  const [lessons, setLessons] = useState({})
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  if (loading || progress.loading || counters.loading || saved.loading) return <p className="page-loading">Loading today…</p>
  const loadError = error || progress.error || counters.error || saved.error
  if (loadError) return <LoadError message={loadError} />

  const datesFor = (goal) => progress.doneDatesByGoal.get(goal.id) ?? new Set()
  // A weekly goal is asked about only if you ticked it today, or if it can't be
  // met this week without today.
  const asked = due.filter(
    (goal) =>
      goal.frequency !== 'weekly' ||
      datesFor(goal).has(todayKey) ||
      isNeededToday(goal, datesFor(goal), todayKey, weekStartKey),
  )
  const note = typedNote ?? saved.data?.note ?? ''
  // What you saved earlier today is matched by title; anything typed now wins.
  const savedLesson = (title) => saved.data?.lessons?.find((lesson) => lesson.title === title)
  const lessonFor = (key, title) => lessons[key] ?? savedLesson(title)
  // Already ticked counts as answered, and so does a saved "missed".
  const answerFor = (goal) =>
    answers[goal.id] ?? (datesFor(goal).has(todayKey) ? true : savedLesson(goal.title) ? false : undefined)

  // Daily counters answer themselves from today's count.
  const counted = listCounters(counters.saved, todayKey).filter((counter) => counter.period === 'day')

  async function handleSave(event) {
    event.preventDefault()
    if (asked.some((goal) => answerFor(goal) === undefined)) {
      setFormError('Answer each goal first.')
      return
    }
    const missed = asked.filter((goal) => !answerFor(goal))
    // Everything missed, goals and counters, each needing a reason.
    const short = counted.filter((counter) => !isMetOn(counter, todayKey))
    const allMissed = [
      ...missed.map((goal) => ({ key: goal.id, title: goal.title })),
      ...short.map((counter) => ({ key: `counter:${counter.id}`, title: counter.name })),
    ]
    if (!allMissed.every((item) => isLessonComplete(lessonFor(item.key, item.title)))) {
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
      // Water not saved yet is saved at zero, so the review knows it was missed.
      // Saved counters are left alone: another device may have added to them.
      for (const counter of counted.filter((item) => !counters.saved.some((other) => other.id === item.id))) {
        await counters.setDay(counter, todayKey, 0)
      }
      await saveCheckin(user.uid, todayKey, {
        note,
        done: asked.length + counted.length - allMissed.length,
        missed: allMissed.length,
        lessons: allMissed.map((item) => ({
          title: item.title,
          reason: lessonFor(item.key, item.title).reason,
          next: lessonFor(item.key, item.title).next.trim(),
        })),
      })
      navigate('/')
    } catch (firestoreError) {
      setFormError(getFirestoreErrorMessage(firestoreError))
      setSaving(false)
    }
  }

  function setLesson(key, title, field, value) {
    setLessons((previous) => ({ ...previous, [key]: { ...(previous[key] ?? savedLesson(title)), [field]: value } }))
  }

  function whyFields(key, title) {
    return (
      <div className="checkin-why">
        <div className="form-field">
          <label htmlFor={`reason-${key}`}>Why did you miss it?</label>
          <select
            id={`reason-${key}`}
            value={lessonFor(key, title)?.reason ?? ''}
            onChange={(event) => setLesson(key, title, 'reason', event.target.value)}
          >
            <option value="">Pick a reason</option>
            {MISSED_REASONS.map((reason) => (
              <option key={reason}>{reason}</option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor={`next-${key}`}>What can you do differently?</label>
          <input
            id={`next-${key}`}
            value={lessonFor(key, title)?.next ?? ''}
            maxLength={MAX_NOTE_LENGTH}
            onChange={(event) => setLesson(key, title, 'next', event.target.value)}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="narrow">
      <BackLink to="/" label="Home" />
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
            {answerFor(goal) === false && whyFields(goal.id, goal.title)}
          </div>
        ))}
        {counted.map((counter) => (
          <div key={counter.id}>
            <div className="card checkin-row">
              <span>{counter.name}</span>
              <span className="muted">
                {isMetOn(counter, todayKey) ? 'Achieved' : 'Missed'} · {amountText(counter, countOn(counter, todayKey))}
              </span>
            </div>
            {!isMetOn(counter, todayKey) && whyFields(`counter:${counter.id}`, counter.name)}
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
    </div>
  )
}

export default CheckIn
