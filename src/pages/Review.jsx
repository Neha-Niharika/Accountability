// The Sunday review: what you did this week, what is still open or slipped, your
// notes, what the misses cost and next week's top three. It works any day of the week.
import { useState } from 'react'
import LoadError from '../components/LoadError'
import RewardProgress from '../components/RewardProgress'
import { CheckIcon } from '../components/Icons'
import { useAuth } from '../hooks/useAuth'
import { useCounters } from '../hooks/useCounters'
import { useGoals } from '../hooks/useGoals'
import { useLoad } from '../hooks/useLoad'
import { useProgressRange } from '../hooks/useProgressRange'
import { useToday } from '../hooks/useToday'
import { getFirestoreErrorMessage } from '../services/goalService'
import { getCheckins, getReview, saveReview } from '../services/reviewService'
import { getRewards } from '../services/rewardService'
import { getSessions } from '../services/sessionService'
import { amountText, isMetOn, isMissedOn, listCounters, PERIOD_LABELS, periodTotal } from '../utils/counters'
import { addDays, dateKeysBetween, parseDateKey, startOfWeek, toDateKey } from '../utils/dates'
import { isDoneForPeriod, isFinishedSince, weekCount } from '../utils/progress'
import { FREEZES_FROM, nearestReward } from '../utils/rewards'
import { isGoalInRange, streakStats } from '../utils/stats'
import { MAX_GOAL_TITLE_LENGTH } from '../utils/validation'
import { daysText } from '../utils/dates'
import BackLink from '../components/BackLink'

const FIRST_KEY = '0000-01-01'
const weekdayFormatter = new Intl.DateTimeFormat(undefined, { weekday: 'short' })
const longWeekdayFormatter = new Intl.DateTimeFormat(undefined, { weekday: 'long' })

// A count and, below it, the goals it counts.
function DoneList({ title, goals }) {
  return (
    <>
      <p>
        <strong>{title}</strong>
      </p>
      {goals.length > 0 && (
        <ul className="review-ticks">
          {goals.map((goal) => (
            <li key={goal.id}>
              <CheckIcon size={16} />
              {goal.title}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function Review() {
  const { user } = useAuth()
  const today = useToday()
  const todayKey = toDateKey(today)
  const monday = startOfWeek(today)
  const fromKey = toDateKey(monday)
  const toKey = toDateKey(addDays(monday, 6))
  const { goals, loading: goalsLoading, error: goalsError } = useGoals(user.uid)
  const activeGoals = goals.filter((goal) => goal.status === 'active')
  const progress = useProgressRange(
    user.uid,
    activeGoals.map((goal) => goal.id),
    FIRST_KEY,
    todayKey,
  )
  const week = useLoad(
    `review|${user.uid}|${fromKey}`,
    async () => {
      const [saved, checkins, sessions, rewards] = await Promise.all([
        getReview(user.uid, fromKey),
        getCheckins(user.uid, fromKey, toKey),
        getSessions(user.uid, fromKey, toKey),
        getRewards(user.uid),
      ])
      return { saved, checkins, sessions, rewards }
    },
    { saved: null, checkins: [], sessions: [], rewards: [] },
  )
  const counters = useCounters(user.uid)
  const [typed, setTyped] = useState(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [actionError, setActionError] = useState('')

  if (goalsLoading || progress.loading || week.loading || counters.loading) return <p className="page-loading">Loading your week…</p>
  const loadError = goalsError || progress.error || week.error || counters.error
  if (loadError) return <LoadError message={loadError} />

  const { saved, checkins, sessions, rewards } = week.data
  const priorities = typed ?? saved?.priorities ?? ['', '', '']
  const streak = streakStats(activeGoals, progress.doneDatesByGoal, todayKey, { freezesFrom: FREEZES_FROM })
  const thisWeek = (dates) => dates.filter((date) => date >= fromKey && date <= toKey)
  const goodDays = thisWeek(streak.goodDays).length
  const missed = thisWeek(streak.missedDays).length
  const focusMinutes = sessions.reduce((sum, session) => sum + session.minutes, 0)
  // Today isn't over, so it can't have slipped yet.
  const pastDays = dateKeysBetween(fromKey, todayKey).filter((date) => date < todayKey)
  const slipped = activeGoals
    .filter((goal) => goal.frequency === 'daily')
    .map((goal) => ({
      goal,
      days: pastDays.filter(
        (date) => isGoalInRange(goal, date, date) && !progress.doneDatesByGoal.get(goal.id)?.has(date),
      ),
    }))
    .filter((item) => item.days.length > 0)
  // Weekly goals have until Sunday night, so one not met yet is open, not missed.
  const weeklyGoals = activeGoals
    .filter((goal) => goal.frequency === 'weekly' && isGoalInRange(goal, fromKey, todayKey))
    .map((goal) => {
      const dates = progress.doneDatesByGoal.get(goal.id) ?? new Set()
      const days = weekCount(dates, fromKey, todayKey)
      return { goal, met: isDoneForPeriod(goal, dates, todayKey, fromKey), text: `${days} of ${goal.timesPerWeek ?? 1}` }
    })
  const weeklyMet = weeklyGoals.filter((item) => item.met)
  const weeklyOpen = weeklyGoals.filter((item) => !item.met)
  const finished = goals.filter((goal) => isFinishedSince(goal, monday))
  const notes = checkins.filter((checkin) => checkin.note)
  const counted = listCounters(counters.saved, todayKey)
  const weekKeys = dateKeysBetween(fromKey, todayKey)
  const countedLines = counted.map((counter) =>
    counter.period === 'day'
      ? `${counter.name}: ${daysText(weekKeys.filter((key) => isMetOn(counter, key)).length)}`
      : `${counter.name}: ${amountText(counter, periodTotal(counter, todayKey))} ${PERIOD_LABELS[counter.period]}`,
  )
  const allSlipped = [
    ...slipped.map(({ goal, days }) => ({ key: goal.id, title: goal.title, days })),
    ...counted
      .map((counter) => ({
        key: `counter:${counter.id}`,
        title: counter.name,
        days: pastDays.filter((date) => isMissedOn(counter, date, todayKey)),
      }))
      .filter((item) => item.days.length > 0),
  ]
  const next = nearestReward(rewards, streak.goodDays, streak.missedDays)
  const daysWithMisses = checkins.filter((checkin) => checkin.lessons?.length)

  async function handleSave(event) {
    event.preventDefault()
    setMessage('')
    setActionError('')
    setSaving(true)
    try {
      await saveReview(user.uid, fromKey, { priorities, goodDays, missedDays: missed, focusMinutes })
      setMessage('Review saved.')
    } catch (firestoreError) {
      setActionError(getFirestoreErrorMessage(firestoreError))
    } finally {
      setSaving(false)
    }
  }

  // You choose who sees it: your phone's share sheet, or the clipboard.
  async function handleShare() {
    const lines = [
      `My week: daily minimum on ${goodDays} of 7 days, ${focusMinutes} focus minutes.`,
      ...(weeklyGoals.length > 0 ? [`Weekly goals: ${weeklyMet.length} of ${weeklyGoals.length} done.`] : []),
      ...(finished.length > 0 ? [`One-time steps: ${finished.length} done.`] : []),
      ...allSlipped.map((item) => `Slipped: ${item.title} (${item.days.length} day${item.days.length === 1 ? '' : 's'})`),
    ]
    setMessage('')
    setActionError('')
    try {
      if (navigator.share) await navigator.share({ text: lines.join('\n') })
      else {
        await navigator.clipboard.writeText(lines.join('\n'))
        setMessage('Copied. Paste it to your group.')
      }
    } catch (error) {
      // Closing the share sheet is not a failure.
      if (error?.name !== 'AbortError') setActionError('Couldn’t share. Please try again.')
    }
  }

  return (
    <div className="narrow">
      <BackLink to="/me" label="Me" />
      <div className="page-header">
        <h1>Sunday review</h1>
      </div>

      <div className="columns review-columns">
      <div className="column">
      <h2 className="section-title">Done</h2>
      <div className="card">
        <p className="today-summary-count">{daysText(goodDays, 'good day')} this week</p>
        <p className="muted">{focusMinutes} focus minutes</p>
        {countedLines.map((line) => (
          <p key={line} className="muted">
            {line}
          </p>
        ))}
        {weeklyGoals.length > 0 && (
          <DoneList title={`Weekly goals: ${weeklyMet.length} of ${weeklyGoals.length}`} goals={weeklyMet.map((item) => item.goal)} />
        )}
        {finished.length > 0 && <DoneList title={`One-time steps: ${finished.length} done`} goals={finished} />}
      </div>

      {weeklyOpen.length > 0 && (
        <>
          <h2 className="section-title">{todayKey === toKey ? 'Still open today' : 'Still open until Sunday'}</h2>
          <div className="card">
            {weeklyOpen.map(({ goal, text }) => (
              <p key={goal.id}>
                <strong>{goal.title}</strong> <span className="muted">{text}</span>
              </p>
            ))}
          </div>
        </>
      )}

      <h2 className="section-title">Slipped</h2>
      <div className="card">
        {allSlipped.length === 0 && <p>Nothing so far. Well done.</p>}
        {allSlipped.map(({ key, title, days }) => (
          <p key={key}>
            <strong>{title}</strong>{' '}
            <span className="muted">{days.map((date) => weekdayFormatter.format(parseDateKey(date))).join(', ')}</span>
          </p>
        ))}
      </div>
      </div>

      {notes.length + daysWithMisses.length > 0 && (
        <div className="column">
          {notes.length > 0 && (
            <>
              <h2 className="section-title">Your notes</h2>
              <div className="card">
                {notes.map((checkin) => (
                  <p key={checkin.date}>
                    <strong>{weekdayFormatter.format(parseDateKey(checkin.date))}</strong> {checkin.note}
                  </p>
                ))}
              </div>
            </>
          )}
          {daysWithMisses.length > 0 && (
            <>
              <h2 className="section-title">Why, and next time</h2>
              <div className="card">
                {daysWithMisses.map(({ date, lessons }) => (
                  <div key={date} className="lesson-day">
                    <strong>{longWeekdayFormatter.format(parseDateKey(date))}</strong>
                    {lessons.map((lesson, index) => (
                      <p key={index}>
                        {lesson.title}: <span className="muted">{lesson.reason}</span>
                      </p>
                    ))}
                    {/* Older check-ins have one for each miss, newer ones the same for all. */}
                    <p className="muted">Next time: {[...new Set(lessons.map((lesson) => lesson.next))].join('; ')}</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      <div className="column">
      <h2 className="section-title">Rewards</h2>
      <div className="card">
        <p className="today-summary-count">
          {!next ? 'No reward set yet' : next.toGo === 0 ? `${next.reward.name} is yours` : `${next.reward.name} in ${daysText(next.toGo, 'good day')}`}
        </p>
        {next?.toGo > 0 && <RewardProgress {...next} />}
        {next?.toGo > 0 && next.pushed > 0 && (
          <p className="muted">
            Missed days have pushed {next.reward.name} back {next.pushed} days.
          </p>
        )}
        {missed === 0 && <p className="muted">No missed days that a freeze didn’t cover this week.</p>}
      </div>

      <h2 className="section-title">Next week’s top 3</h2>
      <p className="muted">They show in your planner next week.</p>
      <form onSubmit={handleSave}>
        {priorities.map((priority, index) => (
          <div key={index} className="form-field">
            <label htmlFor={`priority-${index}`}>Priority {index + 1}</label>
            <input
              id={`priority-${index}`}
              value={priority}
              maxLength={MAX_GOAL_TITLE_LENGTH}
              onChange={(event) => setTyped(priorities.map((old, i) => (i === index ? event.target.value : old)))}
            />
          </div>
        ))}
        {message && (
          <p className="status status-success" role="status">
            {message}
          </p>
        )}
        {actionError && <p className="status status-error">{actionError}</p>}
        <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
          {saving ? 'Saving…' : 'Save review'}
        </button>
        <button type="button" className="btn btn-secondary btn-block timer-retry" onClick={handleShare}>
          Share done and slipped
        </button>
      </form>
      </div>
      </div>
    </div>
  )
}

export default Review
