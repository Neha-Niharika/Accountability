import { Link } from 'react-router-dom'
import { frequencyLabel } from '../utils/constants'
import { CategoryIcon, CheckIcon } from './Icons'
import MinimumTag from './MinimumTag'

// One goal in the dashboard feed, with a round check button on the right.
// `doneToday`: there is a record for today, so the check can be undone here.
// `done`: nothing more to do today. `daysThisWeek` is shown for goals done
// several days a week.
// Group goals pass `to` (their group page) and `label` (the group's name).
// `purpose` is the big goal a step serves. `minimum`: it is in your daily minimum.
// `lastChance`: the week can't be met without today.
function TodayGoalItem({
  goal, done, doneToday, busy, daysThisWeek, onToggle, purpose, minimum, lastChance,
  to = `/goals/${goal.id}`, label = goal.category,
}) {
  // A weekly goal done on an earlier day is undone from its details page.
  const doneEarlierThisWeek = done && !doneToday

  let buttonLabel = `Mark "${goal.title}" as done for today`
  if (doneToday) buttonLabel = `Undo "${goal.title}" for today`
  if (doneEarlierThisWeek) buttonLabel = `"${goal.title}" is done this week`

  return (
    <li className={`feed-item${done ? ' feed-item-done' : ''}`}>
      <span className="icon-box" aria-hidden="true">
        <CategoryIcon category={goal.category} />
      </span>

      <div className="feed-item-text">
        <Link to={to} className="feed-item-title">
          {goal.title}
        </Link>
        <span className="feed-item-meta">
          {label} · {frequencyLabel(goal)}
          {goal.timesPerWeek > 1 && ` · ${daysThisWeek} done`}
          {doneEarlierThisWeek && ' · Done this week'}
          {lastChance && !done && ' · Last chance today'}
        </span>
        {minimum && <MinimumTag />}
        {purpose && (
          <Link to={`/plans/${purpose.id}`} className="goal-tag">
            for {purpose.title}
          </Link>
        )}
      </div>

      <button
        type="button"
        className={`check-button${done ? ' check-button-checked' : ''}`}
        onClick={() => onToggle(goal, !doneToday)}
        disabled={busy || doneEarlierThisWeek}
        aria-pressed={done}
        aria-label={buttonLabel}
        title={buttonLabel}
      >
        {done && <CheckIcon />}
      </button>
    </li>
  )
}

export default TodayGoalItem
