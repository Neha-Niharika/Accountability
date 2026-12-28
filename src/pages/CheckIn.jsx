// The evening check-in: say what you achieved, what you missed and what is still
// to do. "Achieved" ticks the goal for today, the other two clear it. Nothing is
// chosen for your goals the first time; opening it again shows what you saved.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import LoadError from '../components/LoadError'
import Select from '../components/Select'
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

const ANSWERS = { achieved: 'Achieved', later: 'Still to do', missed: 'Missed' }

function CheckIn() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const today = useToday()
  const todayKey = toDateKey(today)
  const weekStartKey = toDateKey(startOfWeek(today))
  const { goals, loading, error } = useGoals(user.uid)
  // Something you do once has no day of its own, so the check-in doesn't ask about it.
  const due = goals.filter((goal) => isGoalDueOn(goal, todayKey) && goal.frequency !== 'once')
  const progress = useProgressRange(
    user.uid,
    due.map((goal) => goal.id),
    weekStartKey,
    todayKey,
  )
  const counters = useCounters(user.uid)
  const saved = useLoad(`checkin|${user.uid}|${todayKey}`, () => getCheckin(user.uid, todayKey), null)
  const [answers, setAnswers] = useState({}) // goal or counter -> a key of ANSWERS
  const [reasons, setReasons] = useState({}) // goal or counter -> why it was missed
  // Null until you type, so what you saved shows.
  const [typedNext, setNext] = useState(null)
  const [typedNote, setNote] = useState(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  if (loading || progress.loading || counters.loading || saved.loading) return <p className="page-loading">Loading today…</p>
  const loadError = error || progress.error || counters.error || saved.error
  if (loadError) return <LoadError message={loadError} />

  const datesFor = (goal) => progress.doneDatesByGoal.get(goal.id) ?? new Set()
  const isTicked = (goal) => datesFor(goal).has(todayKey)
  // A weekly goal is asked about only if you ticked it today, or if it can't be
  // met this week without today.
  const asked = due.filter(
    (goal) =>
      goal.frequency !== 'weekly' || isTicked(goal) || isNeededToday(goal, datesFor(goal), todayKey, weekStartKey),
  )
  const counted = listCounters(counters.saved, todayKey).filter((counter) => counter.period === 'day')

  // What you saved earlier today is matched by title; anything chosen now wins.
  const savedLesson = (title) => saved.data?.lessons?.find((lesson) => lesson.title === title)
  const reasonFor = ({ key, title }) => reasons[key] ?? savedLesson(title)?.reason ?? ''
  const next = typedNext ?? saved.data?.lessons?.[0]?.next ?? ''
  const note = typedNote ?? saved.data?.note ?? ''

  function answerFor(key, title, ticked) {
    if (answers[key]) return answers[key]
    if (ticked) return 'achieved'
    if (savedLesson(title)) return 'missed'
    // Saved with neither a tick nor a reason: you left it for later.
    return saved.data ? 'later' : undefined
  }

  const items = [
    ...asked.map((goal) => ({
      key: goal.id,
      title: goal.title,
      choices: ['achieved', 'later', 'missed'],
      answer: answerFor(goal.id, goal.title, isTicked(goal)),
    })),
    // Daily counters know if they were reached. The day isn't over, so one that
    // wasn't is still to do, until you say you missed it.
    ...counted.map((counter) => {
      const key = `counter:${counter.id}`
      const met = isMetOn(counter, todayKey)
      return {
        key,
        title: counter.name,
        amount: amountText(counter, countOn(counter, todayKey)),
        choices: met ? [] : ['later', 'missed'],
        answer: met ? 'achieved' : (answerFor(key, counter.name, false) ?? 'later'),
      }
    }),
  ]
  const missed = items.filter((item) => item.answer === 'missed')

  // Any change can answer what the message asked for, so it goes away.
  function change(set, value) {
    set(value)
    setFormError('')
  }

  async function handleSave(event) {
    event.preventDefault()
    if (items.some((item) => !item.answer)) {
      setFormError('Answer each goal first.')
      return
    }
    // One plan for tomorrow, kept with each miss so the Sunday review can show it.
    const lessons = missed.map((item) => ({ title: item.title, reason: reasonFor(item), next: next.trim() }))
    if (!lessons.every((lesson) => isLessonComplete(lesson))) {
      setFormError('Pick a reason for each missed one, and write what you’ll do differently tomorrow.')
      return
    }
    setFormError('')
    setSaving(true)
    try {
      for (const goal of asked) {
        const achieved = items.find((item) => item.key === goal.id).answer === 'achieved'
        if (achieved && !isTicked(goal)) await markGoalDone(user.uid, goal.id, todayKey)
        if (!achieved && isTicked(goal)) await undoGoalDone(user.uid, goal.id, todayKey)
        // Keep our copy in step, so a retry after a failure doesn't repeat a write.
        progress.updateDoneDates(goal.id, (dates) => {
          const updated = new Set(dates)
          if (achieved) updated.add(todayKey)
          else updated.delete(todayKey)
          return updated
        })
      }
      // Water not saved yet is saved at zero, so the review knows it was missed.
      // Saved counters are left alone: another device may have added to them.
      for (const counter of counted.filter((item) => !counters.saved.some((other) => other.id === item.id))) {
        await counters.setDay(counter, todayKey, 0)
      }
      await saveCheckin(user.uid, todayKey, {
        note,
        done: items.filter((item) => item.answer === 'achieved').length,
        missed: missed.length,
        lessons,
      })
      navigate('/')
    } catch (firestoreError) {
      setFormError(getFirestoreErrorMessage(firestoreError))
      setSaving(false)
    }
  }

  return (
    <div className="narrow checkin-page">
      <BackLink to="/" label="Home" />
      <div className="page-header">
        <h1>How did today go?</h1>
      </div>
      <form onSubmit={handleSave} noValidate>
        <div className="column checkin-goals">
          {asked.length === 0 && <p className="muted">Nothing was due today. You can still leave a note.</p>}
          {items.map((item) => (
            <div key={item.key} className="card checkin-goal">
              <fieldset className="checkin-row">
                <legend className="visually-hidden">{item.amount ? `${item.title}: ${item.amount}` : item.title}</legend>
                <span className="checkin-title" aria-hidden="true">
                  {item.title}
                  {item.amount && <span className="muted">{item.amount}</span>}
                </span>
                {item.choices.length === 0 && <span className="muted">Achieved</span>}
                {item.choices.map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    className={`btn btn-small ${item.answer === choice ? 'btn-dark' : 'btn-secondary'}`}
                    aria-pressed={item.answer === choice}
                    onClick={() => change(setAnswers, (previous) => ({ ...previous, [item.key]: choice }))}
                  >
                    {ANSWERS[choice]}
                  </button>
                ))}
              </fieldset>
              {item.answer === 'missed' && (
                <div className="form-field checkin-why">
                  <label htmlFor={`reason-${item.key}`} className="visually-hidden">
                    Why did you miss it?
                  </label>
                  <Select
                    id={`reason-${item.key}`}
                    value={reasonFor(item)}
                    onChange={(event) => change(setReasons, (previous) => ({ ...previous, [item.key]: event.target.value }))}
                  >
                    <option value="">Why? Pick a reason</option>
                    {MISSED_REASONS.map((reason) => (
                      <option key={reason}>{reason}</option>
                    ))}
                  </Select>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="card checkin-end">
          {/* Asked once for the whole day, not once for each miss. */}
          {missed.length > 0 && (
            <div className="form-field">
              <label htmlFor="checkin-next">What will you do differently tomorrow?</label>
              <input id="checkin-next" value={next} maxLength={MAX_NOTE_LENGTH} onChange={(event) => change(setNext, event.target.value)} />
            </div>
          )}
          <div className="form-field">
            <label htmlFor="checkin-note">What got in the way, or what else went well? (optional)</label>
            <input id="checkin-note" value={note} maxLength={MAX_NOTE_LENGTH} onChange={(event) => setNote(event.target.value)} />
          </div>
          {items.some((item) => item.answer === 'later') && (
            <p className="muted checkin-later">Anything still to do counts as missed if it isn’t ticked by midnight.</p>
          )}
          {formError && (
            <p className="status status-error" role="alert">
              {formError}
            </p>
          )}
          <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
            {saving ? 'Saving…' : 'Save my day'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default CheckIn
