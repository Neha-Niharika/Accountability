// Counter goals on the Month tab: days reached for daily ones, the month's
// total for monthly ones, and how much was added for weekly ones.
import { useCounters } from '../hooks/useCounters'
import { countOn, isMetOn, listCounters, periodTotal } from '../utils/counters'
import LoadError from './LoadError'

function summary(counter, keys) {
  if (counter.period === 'day') {
    // Days before it was added don't count against you.
    const due = keys.filter((key) => key >= counter.since || isMetOn(counter, key)).length
    const met = keys.filter((key) => isMetOn(counter, key)).length
    return { text: `Reached on ${met} of ${due} days`, part: due ? met / due : 0 }
  }
  if (counter.period === 'month') {
    const total = keys.length ? periodTotal(counter, keys[0]) : 0
    return { text: `₹${total} of ₹${counter.target}`, part: total / counter.target }
  }
  const total = keys.reduce((sum, key) => sum + countOn(counter, key), 0)
  return { text: `${total} ${counter.unit} · aim for ${counter.target} a week`, part: null }
}

// `days` are the month's date keys up to today.
function CounterMonth({ uid, days, todayKey }) {
  const { saved, loading, error } = useCounters(uid)

  if (loading) return <p className="page-loading">Loading your counters…</p>
  if (error) return <LoadError message={error} />

  return (
    <>
      <h2 className="section-title">Daily goals you count</h2>
      <ul className="feed-list">
        {listCounters(saved, todayKey).map((counter) => {
          const { text, part } = summary(counter, days)
          return (
            <li key={counter.id} className="feed-item period-item">
              <span className="icon-box" aria-hidden="true">
                {counter.mark}
              </span>
              <div className="feed-item-text">
                <span className="feed-item-title">{counter.name}</span>
                <span className="feed-item-meta">{text}</span>
                {part !== null && (
                  <progress className="counter-progress" value={Math.min(1, part)} max="1" aria-label={counter.name} />
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}

export default CounterMonth
