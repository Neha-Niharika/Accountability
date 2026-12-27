// Dashboard "Rewards" tab: your reward list. Each reward unlocks after some
// good days; a missed day pushes it back. Group rewards are on each group page.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLoad } from '../hooks/useLoad'
import { useProgressRange } from '../hooks/useProgressRange'
import { getFirestoreErrorMessage } from '../services/goalService'
import { addReward, claimReward, deleteReward, getRewards } from '../services/rewardService'
import { addDays, toDateKey } from '../utils/dates'
import { BANDS, FREEZES_FROM, PUSH_DAYS, rewardProgress } from '../utils/rewards'
import { streakStats } from '../utils/stats'
import { MAX_REWARD_NAME_LENGTH, validateReward } from '../utils/validation'
import FormField from './FormField'
import LoadError from './LoadError'
import RewardProgress from './RewardProgress'
import StarBurst from './StarBurst'
import { daysText } from '../utils/dates'

// A streak can go back to a goal's first day, so load every date.
const FIRST_KEY = '0000-01-01'
const EMPTY = { name: '', cost: '' }

// A picture for a reward, picked from words in its name.
const PICTURES = [
  [/chocolate/i, '🍫'],
  [/coffee|tea/i, '☕'],
  [/eat|dinner|lunch|food/i, '🍜'],
  [/trip|travel|holiday|flight/i, '✈️'],
  [/shop|wish|buy/i, '🛍️'],
  [/movie|film/i, '🎬'],
  [/spa|massage/i, '💆'],
  [/book/i, '📖'],
]

function pictureFor(name) {
  return PICTURES.find(([words]) => words.test(name))?.[1] ?? '🎁'
}

function bandText([limit, min, max], index) {
  const price = limit === Infinity ? `over ₹${BANDS[index - 1][0]}` : `up to ₹${limit}`
  return `${price}: ${min} to ${max} days`
}

function RewardsView({ uid, goals, today }) {
  const todayKey = toDateKey(today)
  // Completed goals are finished, so they don't count, as on the Month tab.
  const activeGoals = goals.filter((goal) => goal.status === 'active')
  const progress = useProgressRange(
    uid,
    activeGoals.map((goal) => goal.id),
    FIRST_KEY,
    todayKey,
  )
  const { data: rewards, setData: setRewards, loading, error } = useLoad(`rewards|${uid}`, () => getRewards(uid), [])
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [actionError, setActionError] = useState('')
  // Goes up on each claim; a new key replays the stars.
  const [celebrations, setCelebrations] = useState(0)

  function handleChange(event) {
    const { name, value } = event.target
    setValues((previous) => ({ ...previous, [name]: value }))
  }

  async function run(action) {
    setMessage('')
    setActionError('')
    setBusy(true)
    try {
      await action()
    } catch (firestoreError) {
      setActionError(getFirestoreErrorMessage(firestoreError))
    } finally {
      setBusy(false)
    }
  }

  function handleAdd(event) {
    event.preventDefault()
    const found = validateReward(values)
    setErrors(found)
    if (Object.keys(found).length > 0) return
    run(async () => {
      const reward = await addReward(uid, values, todayKey)
      setRewards((previous) => [...previous, reward])
      setValues(EMPTY)
      setMessage(`${reward.name} unlocks after ${daysText(reward.days, 'good day')}.`)
    })
  }

  function handleClaim(reward) {
    run(async () => {
      const next = await claimReward(uid, reward, toDateKey(addDays(today, 1)))
      setRewards((previous) => previous.map((other) => (other.id === reward.id ? next : other)))
      setMessage(`Enjoy your ${reward.name}!`)
      setCelebrations((count) => count + 1)
    })
  }

  function handleDelete(reward) {
    if (!window.confirm(`Remove "${reward.name}" from your rewards?`)) return
    run(async () => {
      await deleteReward(uid, reward.id)
      setRewards((previous) => previous.filter((other) => other.id !== reward.id))
    })
  }

  if (progress.loading || loading) return <p className="page-loading">Loading your rewards…</p>
  if (progress.error || error) return <LoadError message={progress.error || error} />

  const streak = streakStats(activeGoals, progress.doneDatesByGoal, todayKey, { freezesFrom: FREEZES_FROM })
  const list = rewards.map((reward) => ({ reward, ...rewardProgress(reward, streak.goodDays, streak.missedDays) }))
  // Picking an earned reward is then the main thing to do here, not adding one.
  const anyEarned = list.some(({ toGo }) => toGo === 0)

  return (
    <div className="rewards-view columns">
      <div className="column">
      <Link to="/review" className="btn btn-secondary btn-block">
        Sunday review
      </Link>
      <p className="muted rewards-intro">
        A good day is one with your daily minimum done. A missed day that no freeze covers pushes a
        reward back {PUSH_DAYS} days.
      </p>
      {message && (
        <p className="status status-success" role="status">
          {message}
        </p>
      )}
      {actionError && <p className="status status-error">{actionError}</p>}

      {celebrations > 0 && <StarBurst key={celebrations} />}

      <h2 className="section-title">My rewards</h2>
      {rewards.length === 0 ? (
        <p className="muted">No rewards yet. Add one below.</p>
      ) : (
        <ul className="feed-list reward-list">
          {list.map(({ reward, done, target, toGo, pushed }) => (
            <li key={reward.id} className="feed-item">
              <span className="reward-picture" aria-hidden="true">
                {pictureFor(reward.name)}
              </span>
              <div className="feed-item-text">
                <span className="feed-item-title">{reward.name}</span>
                <span className="feed-item-meta">
                  ₹{reward.cost}
                  {toGo > 0 ? ` · ${daysText(toGo, 'more good day')}` : ' · earned'}
                  {pushed > 0 && toGo > 0 && ` · pushed back ${pushed}`}
                </span>
                {toGo > 0 && <RewardProgress reward={reward} done={done} target={target} />}
                <button type="button" className="reward-remove" onClick={() => handleDelete(reward)} disabled={busy}>
                  Remove
                </button>
              </div>
              <button
                type="button"
                className={`btn btn-small btn-pill ${toGo === 0 ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => handleClaim(reward)}
                disabled={busy || toGo > 0}
                aria-label={`Pick ${reward.name}`}
              >
                Pick
              </button>
            </li>
          ))}
        </ul>
      )}
      </div>

      <div className="column">
      <form className="card" onSubmit={handleAdd} noValidate>
        <h2>What would you love to earn?</h2>
        <p className="muted">Shopping, a trip, eating out, coffee, hot chocolate…</p>
        <FormField
          label="Reward"
          name="name"
          value={values.name}
          onChange={handleChange}
          error={errors.name}
          maxLength={MAX_REWARD_NAME_LENGTH}
          placeholder="Hot chocolate"
        />
        <FormField
          label="Cost in ₹"
          name="cost"
          type="number"
          min="1"
          value={values.cost}
          onChange={handleChange}
          error={errors.cost}
        />
        <p className="muted">The day is picked at random from the cost: {BANDS.map(bandText).join('; ')}.</p>
        <button type="submit" className={`btn ${anyEarned ? 'btn-dark' : 'btn-primary'} btn-block`} disabled={busy}>
          {busy ? 'Saving…' : 'Add reward'}
        </button>
      </form>
      </div>
    </div>
  )
}

export default RewardsView
