// How far along a reward is: a bar and "5 of 16 good days".
import { daysText } from '../utils/dates'

function RewardProgress({ reward, done, target }) {
  const text = `${done} of ${daysText(target, 'good day')}`
  return (
    <span className="reward-progress">
      <progress value={done} max={target} aria-label={`${reward.name}: ${text}`} />
      <span className="muted">{text}</span>
    </span>
  )
}

export default RewardProgress
