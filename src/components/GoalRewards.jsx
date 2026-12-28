// Rewards on the way to a big goal: an end date, one progress bar with a flag
// at each mark, and a reward of your own for 25, 50, 75 and 100 percent.
import { useState } from 'react'
import { getFirestoreErrorMessage } from '../services/goalService'
import { REWARD_MARKS } from '../utils/goalRewards'
import { validatePlanRewards } from '../utils/validation'
import StarBurst from './StarBurst'

function GoalRewards({ plan, progress, startKey, todayKey, onSave, onClaim }) {
  const saved = REWARD_MARKS.map((_, i) => plan.rewards?.[i] ?? '')
  const [endDate, setEndDate] = useState(plan.endDate ?? '')
  const [rewards, setRewards] = useState(saved)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [burst, setBurst] = useState(0)
  const claimed = plan.claimed ?? []
  const changed = endDate !== (plan.endDate ?? '') || rewards.some((text, i) => text.trim() !== saved[i])
  const next = REWARD_MARKS.findIndex((mark) => (progress ?? 0) < mark)

  async function run(action) {
    setError('')
    setBusy(true)
    try {
      await action()
    } catch (firestoreError) {
      setError(getFirestoreErrorMessage(firestoreError))
    } finally {
      setBusy(false)
    }
  }

  function handleSave(event) {
    event.preventDefault()
    const problem = validatePlanRewards({ endDate, rewards }, startKey)
    if (problem) return setError(problem)
    run(() => onSave({ endDate, rewards: rewards.map((text) => text.trim()) }))
  }

  return (
    <section>
      <h2 className="section-title">Rewards on the way</h2>
      {burst > 0 && <StarBurst key={burst} />}
      <form className="card goal-rewards" onSubmit={handleSave} noValidate>
        <div className="mile-track" role="progressbar" aria-label="Progress to your goal" aria-valuenow={progress ?? 0} aria-valuemin={0} aria-valuemax={100}>
          <span className="mile-fill" style={{ width: `${progress ?? 0}%` }} />
          {REWARD_MARKS.map((mark) => (
            <span key={mark} className={`mile-flag${(progress ?? 0) >= mark ? ' mile-flag-on' : ''}`} style={{ left: `${mark}%` }} aria-hidden="true">
              🎁
            </span>
          ))}
        </div>
        <p className="muted">
          {progress === null
            ? 'Set an end date to see how much of the whole goal is done.'
            : next < 0
              ? 'Whole goal: 100% done. You made it!'
              : `Whole goal: ${progress}% done · ${REWARD_MARKS[next]}% unlocks ${saved[next] || 'your next reward'}`}
        </p>

        <div className="form-field">
          <label htmlFor="plan-end">End date</label>
          <input id="plan-end" type="date" min={todayKey} value={endDate} onChange={(event) => setEndDate(event.target.value)} />
        </div>

        {REWARD_MARKS.map((mark, i) => {
          const got = claimed.includes(mark)
          const earned = progress !== null && progress >= mark
          // Reached, but there is no saved reward to claim yet.
          const missing = earned && !got && !saved[i]
          return (
            <div key={mark} className="mile-row">
              <strong>{mark}%</strong>
              <input
                id={`plan-reward-${mark}`}
                value={rewards[i]}
                maxLength={60}
                placeholder="Reward"
                aria-label={`Reward at ${mark}%`}
                disabled={got}
                onChange={(event) => setRewards(rewards.map((text, at) => (at === i ? event.target.value : text)))}
              />
              <button
                type="button"
                className={`btn btn-small ${earned && !got ? 'btn-primary' : 'btn-secondary'}`}
                disabled={busy || got || !earned || (!missing && changed)}
                onClick={() => {
                  if (missing) return document.getElementById(`plan-reward-${mark}`).focus()
                  run(async () => {
                    await onClaim([...claimed, mark])
                    setBurst((count) => count + 1)
                  })
                }}
              >
                {got ? 'Enjoyed' : missing ? 'Add reward' : earned ? 'Claim' : 'Locked'}
              </button>
            </div>
          )
        })}

        {error && <p className="status status-error">{error}</p>}
        <button type="submit" className="btn btn-secondary btn-block" disabled={busy || !changed}>
          Save rewards
        </button>
      </form>
    </section>
  )
}

export default GoalRewards
