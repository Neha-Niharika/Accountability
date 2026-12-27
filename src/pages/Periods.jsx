// Private period log with an estimate of the next one. It never counts towards
// streaks, points or groups.
import { useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from '../components/Icons'
import LoadError from '../components/LoadError'
import { useAuth } from '../hooks/useAuth'
import { useLoad } from '../hooks/useLoad'
import { useToday } from '../hooks/useToday'
import { getFirestoreErrorMessage } from '../services/goalService'
import { addPeriod, getPeriods, removeItem } from '../services/personalService'
import { dateKeysBetween, endOfMonth, formatDateKey, toDateKey } from '../utils/dates'
import { estimatePeriod, periodError } from '../utils/planning'
import BackLink from '../components/BackLink'

const monthFormatter = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' })

function Periods() {
  const { user } = useAuth()
  const today = useToday()
  const todayKey = toDateKey(today)
  const { data: periods, setData, loading, error } = useLoad(`periods|${user.uid}`, () => getPeriods(user.uid), [])
  const [offset, setOffset] = useState(0)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [formError, setFormError] = useState('')

  if (loading) return <p className="page-loading">Loading your log…</p>
  if (error) return <LoadError message={error} />

  const estimate = estimatePeriod(periods)
  const first = new Date(today.getFullYear(), today.getMonth() + offset, 1)
  const days = dateKeysBetween(toDateKey(first), toDateKey(endOfMonth(first)))
  const blanks = (first.getDay() + 6) % 7

  async function handleAdd(event) {
    event.preventDefault()
    const end = to || from
    const problem = periodError(from, end, periods, todayKey)
    setFormError(problem)
    if (problem) return
    try {
      const period = await addPeriod(user.uid, from, end)
      setData((previous) => [...previous, period])
      setFrom('')
      setTo('')
    } catch (firestoreError) {
      setFormError(getFirestoreErrorMessage(firestoreError))
    }
  }

  async function handleRemove(period) {
    if (!window.confirm(`Remove the period starting ${formatDateKey(period.start)}?`)) return
    try {
      await removeItem(user.uid, 'periods', period.id)
      setData((previous) => previous.filter((other) => other.id !== period.id))
    } catch (firestoreError) {
      setFormError(getFirestoreErrorMessage(firestoreError))
    }
  }

  return (
    <div className="narrow">
      <BackLink to="/me" label="Me" />
      <div className="page-header">
        <h1>Period tracker</h1>
      </div>

      <div className="columns period-columns">
      <div className="column">
      <div className="card">
        {!estimate ? (
          <p>Add a period to get an estimate.</p>
        ) : (
          <>
            <h2>
              {estimate.next < todayKey ? 'Expected ' : 'Next period: around '}
              {formatDateKey(estimate.next)}
            </h2>
            <p className="muted">
              Likely between {formatDateKey(estimate.from)} and {formatDateKey(estimate.to)}.{' '}
              {estimate.cycles ? `Average cycle ${estimate.length} days.` : 'A 28-day guess until you add another.'}
            </p>
            <p className="muted">An estimate only, not medical advice.</p>
          </>
        )}
      </div>

      <div className="period-nav">
        <button type="button" className="period-nav-button" onClick={() => setOffset(offset - 1)} aria-label="Previous month">
          <ChevronLeftIcon />
        </button>
        <p className="period-nav-range">{monthFormatter.format(first)}</p>
        <button type="button" className="period-nav-button" onClick={() => setOffset(offset + 1)} aria-label="Next month">
          <ChevronRightIcon />
        </button>
      </div>
      <ol className="month-days">
        {Array.from({ length: blanks }, (_, i) => (
          <li key={`blank-${i}`} aria-hidden="true" />
        ))}
        {days.map((key) => {
          const logged = periods.some((period) => key >= period.start && key <= period.end)
          const due = !logged && estimate && key >= estimate.next && dayGap(estimate.next, key) < 5
          return (
            <li key={key} className={logged ? 'day-logged' : due ? 'day-due' : ''}>
              {Number(key.slice(8))}
              {(logged || due) && <span className="visually-hidden">{logged ? ' logged' : ' expected'}</span>}
            </li>
          )
        })}
      </ol>
      <p className="muted">Filled: logged. Dashed: expected.</p>

      </div>

      <div className="column">
      <form className="card" onSubmit={handleAdd} noValidate>
        <h2>Add a period</h2>
        <p className="muted">Today or any time in the past 12 months.</p>
        <div className="form-field">
          <label htmlFor="period-from">First day</label>
          <input id="period-from" type="date" max={todayKey} value={from} onChange={(event) => setFrom(event.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="period-to">Last day</label>
          <input id="period-to" type="date" max={todayKey} value={to} onChange={(event) => setTo(event.target.value)} />
        </div>
        {formError && (
          <p className="status status-error" role="alert">
            {formError}
          </p>
        )}
        <button type="submit" className="btn btn-primary btn-block">
          Save period
        </button>
      </form>

      </div>

      <div className="column">
      <h2 className="section-title">History ({periods.length})</h2>
      {[...periods]
        .sort((a, b) => b.start.localeCompare(a.start))
        .map((period) => (
          <div key={period.id} className="card list-row">
            <span>
              {formatDateKey(period.start)} to {formatDateKey(period.end)}
            </span>
            <button type="button" className="reward-remove" onClick={() => handleRemove(period)}>
              Remove
            </button>
          </div>
        ))}
      <p className="muted">Only you can see this.</p>
      </div>
      </div>
    </div>
  )
}

function dayGap(fromKey, toKey) {
  return dateKeysBetween(fromKey, toKey).length - 1
}

export default Periods
