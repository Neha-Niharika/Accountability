// Marks a goal that is in your daily minimum: only those decide your streak.
import { FlameIcon } from './Icons'

function MinimumTag() {
  return (
    <span className="goal-tag minimum-tag">
      <FlameIcon size={14} />
      Daily minimum
    </span>
  )
}

export default MinimumTag
