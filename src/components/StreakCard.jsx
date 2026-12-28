// The top of the Today tab: your streak with a moving flame, a ring for today's
// daily minimum, this week's days and your freezes. A phone shows it as one slim
// line, so your goals are on the first screen; a tap opens the rest.
import { useState } from 'react'
import { ChevronDownIcon, FlameIcon } from './Icons'

const RADIUS = 34
const LENGTH = 2 * Math.PI * RADIUS
const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

// `week` is seven booleans, Monday first: was that day a good one?
function StreakCard({ current, freezes, done, total, week, hasMinimum, level, points }) {
  const [open, setOpen] = useState(false)
  const closed = total > 0 && done === total
  let status = hasMinimum ? `${total - done} of your daily minimum left` : `${total - done} left today`
  if (closed) status = 'Today counts. Well done.'
  if (total === 0) status = 'Nothing due today.'

  return (
    <section
      className={`hero-dark streak-card${closed ? ' streak-card-closed' : ''}${open ? ' streak-card-open' : ''}`}
      aria-label="Your streak"
    >
      <div className="streak-card-top">
        <div>
          <p className="streak-card-small streak-card-more">Current streak</p>
          <p className="streak-card-count">
            <span className={`flame${current > 0 || closed ? ' flame-alive' : ''}`}>
              <FlameIcon size={30} />
            </span>
            {current} day{current === 1 ? '' : 's'}
          </p>
          <p className="streak-card-small" role="status">
            {status}
          </p>
        </div>
        <div className="streak-ring">
          <svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true">
            <circle cx="42" cy="42" r={RADIUS} className="streak-ring-track" />
            {done > 0 && (
              <circle
                cx="42"
                cy="42"
                r={RADIUS}
                className="streak-ring-fill"
                strokeDasharray={LENGTH}
                strokeDashoffset={LENGTH * (1 - done / total)}
              />
            )}
          </svg>
          <span>
            {done}/{total}
          </span>
          <p className="streak-ring-label">{hasMinimum ? 'Daily minimum' : 'Today'}</p>
        </div>
      </div>
      <ol className="streak-week" aria-label="This week">
        {WEEKDAYS.map((letter, index) => (
          <li key={index} className={week[index] ? 'streak-week-on' : ''}>
            {letter}
            <span className="visually-hidden">{week[index] ? ' done' : ' not done'}</span>
          </li>
        ))}
      </ol>
      <p className="streak-card-small streak-card-more">
        Level {level} · {points} points · {freezes} freeze{freezes === 1 ? '' : 's'} saved
      </p>
      <p className="streak-card-help streak-card-more">
        A good day gives 20 points, and 100 points are a level. Every 7 good days save a freeze, which covers a day you miss.
      </p>
      {/* Only on phones. It covers the card, so a tap anywhere on it works. */}
      <button
        type="button"
        className="streak-card-toggle"
        aria-expanded={open}
        aria-label="Level, points and freezes"
        onClick={() => setOpen(!open)}
      >
        <ChevronDownIcon size={20} />
      </button>
    </section>
  )
}

export default StreakCard
