// Counter goals on the Week tab: one row of days each. Tap a past day of a
// daily counter to mark it reached or clear it.
import { useCounters } from '../hooks/useCounters'
import { amountText, isMetOn, isMissedOn, listCounters, PERIOD_LABELS, periodTotal } from '../utils/counters'
import { parseDateKey } from '../utils/dates'
import { CheckIcon } from './Icons'
import LoadError from './LoadError'
import { daysText } from '../utils/dates'

const weekdayFormatter = new Intl.DateTimeFormat(undefined, { weekday: 'narrow' })
const longDayFormatter = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'short' })

function CounterWeek({ uid, days, todayKey }) {
  const { saved, loading, error, actionError, setDay } = useCounters(uid)

  if (loading) return <p className="page-loading">Loading your counters…</p>
  if (error) return <LoadError message={error} />

  // The total shown is for the week on screen, or today within it.
  const onScreen = days.includes(todayKey) ? todayKey : days[days.length - 1]

  return (
    <>
      <h2 className="section-title">Daily goals you count</h2>
      {actionError && <p className="status status-error">{actionError}</p>}
      <ul className="feed-list">
        {listCounters(saved, todayKey).map((counter) => (
          <li key={counter.id} className="feed-item period-item">
            <span className="icon-box" aria-hidden="true">
              {counter.mark}
            </span>
            <div className="feed-item-text">
              <span className="feed-item-title">{counter.name}</span>
              <span className="feed-item-meta">
                {counter.period !== 'day' || onScreen === todayKey
                  ? `${amountText(counter, periodTotal(counter, onScreen))} ${onScreen === todayKey ? PERIOD_LABELS[counter.period] : ''}`
                  : `Reached on ${daysText(days.filter((key) => isMetOn(counter, key)).length)}`}
              </span>
              <ol className="week-row" aria-label={`${counter.name}, this week`}>
                {days.map((dateKey) => {
                  const met = isMetOn(counter, dateKey)
                  const state = met ? 'done' : isMissedOn(counter, dateKey, todayKey) ? 'missed' : 'off'
                  const day = longDayFormatter.format(parseDateKey(dateKey))
                  const content = met ? <CheckIcon size={14} /> : weekdayFormatter.format(parseDateKey(dateKey))

                  if (counter.period === 'day' && dateKey < todayKey) {
                    const action = `${met ? 'Clear' : 'Mark'} ${counter.name} ${met ? 'for' : 'done for'} ${day}`
                    return (
                      <li key={dateKey}>
                        <button
                          type="button"
                          className={`day-cell day-cell-${state} day-cell-button`}
                          onClick={() => setDay(counter, dateKey, met ? 0 : counter.target)}
                          aria-pressed={met}
                          aria-label={action}
                          title={action}
                        >
                          {content}
                        </button>
                      </li>
                    )
                  }

                  const label = `${day}: ${met ? 'done' : 'not done'}`
                  return (
                    <li key={dateKey} className={`day-cell day-cell-${state}`} title={label}>
                      {content}
                      <span className="visually-hidden">{label}</span>
                    </li>
                  )
                })}
              </ol>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}

export default CounterWeek
