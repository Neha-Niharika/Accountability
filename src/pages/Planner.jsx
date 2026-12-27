// Your to-dos by day, week or month. Star up to three top priorities a day.
// To-dos never count towards your streak.
import { useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from '../components/Icons'
import LoadError from '../components/LoadError'
import { useAuth } from '../hooks/useAuth'
import { useLoad } from '../hooks/useLoad'
import { useToday } from '../hooks/useToday'
import { getFirestoreErrorMessage } from '../services/goalService'
import { addTask, getTasks, removeItem, updateTask } from '../services/personalService'
import { getReview } from '../services/reviewService'
import { addDays, dateKeysBetween, endOfMonth, parseDateKey, startOfWeek, toDateKey } from '../utils/dates'
import { MAX_TOP_TASKS } from '../utils/planning'

const VIEWS = { day: 'Day', week: 'Week', month: 'Month' }
const dayLabel = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'short' })
const shortLabel = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' })
const monthLabel = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' })

function rangeLabel(view, date, from, to) {
  if (view === 'day') return dayLabel.format(date)
  if (view === 'month') return monthLabel.format(date)
  return `${shortLabel.format(parseDateKey(from))} – ${shortLabel.format(parseDateKey(to))}`
}

function rangeFor(view, date) {
  if (view === 'day') return [date, date]
  if (view === 'week') return [startOfWeek(date), addDays(startOfWeek(date), 6)]
  return [new Date(date.getFullYear(), date.getMonth(), 1), endOfMonth(date)]
}

function Planner() {
  const { user } = useAuth()
  const today = useToday()
  const [view, setView] = useState('day')
  const [offset, setOffset] = useState(0)
  const [title, setTitle] = useState('')
  const [actionError, setActionError] = useState('')

  const date =
    view === 'month'
      ? new Date(today.getFullYear(), today.getMonth() + offset, 1)
      : addDays(today, offset * (view === 'week' ? 7 : 1))
  const [from, to] = rangeFor(view, date).map(toDateKey)
  const { data: tasks, setData, loading, error } = useLoad(`tasks|${user.uid}|${from}|${to}`, () => getTasks(user.uid, from, to), [])

  // The top 3 you wrote in last week's Sunday review lead this week.
  const lastWeek = toDateKey(addDays(startOfWeek(date), -7))
  const review = useLoad(`planner-review|${user.uid}|${lastWeek}`, () => getReview(user.uid, lastWeek), null)
  const priorities = view === 'month' || review.loading ? [] : (review.data?.priorities.filter(Boolean) ?? [])

  async function run(action) {
    setActionError('')
    try {
      await action()
    } catch (firestoreError) {
      setActionError(getFirestoreErrorMessage(firestoreError))
    }
  }

  function handleAdd(event) {
    event.preventDefault()
    if (!title.trim()) return
    run(async () => {
      const task = await addTask(user.uid, title, from)
      setData((previous) => [...previous, task])
      setTitle('')
    })
  }

  function change(task, values) {
    run(async () => {
      await updateTask(user.uid, task.id, values)
      setData((previous) => previous.map((other) => (other.id === task.id ? { ...other, ...values } : other)))
    })
  }

  function remove(task) {
    run(async () => {
      await removeItem(user.uid, 'tasks', task.id)
      setData((previous) => previous.filter((other) => other.id !== task.id))
    })
  }

  function renderTask(task) {
    const topFull = !task.top && tasks.filter((other) => other.date === task.date && other.top).length >= MAX_TOP_TASKS
    return (
      <li key={task.id} className="task-row">
        <button type="button" className={`task-star${task.top ? ' task-star-on' : ''}`} aria-pressed={task.top} aria-label={`Top priority: ${task.title}`} disabled={topFull} onClick={() => change(task, { top: !task.top })}>
          {task.top ? '★' : '☆'}
        </button>
        <label className={task.done ? 'task-done' : ''}>
          <input type="checkbox" checked={task.done} onChange={() => change(task, { done: !task.done })} />
          <span>{task.title}</span>
        </label>
        <button type="button" className="reward-remove" onClick={() => remove(task)} aria-label={`Remove ${task.title}`}>
          Remove
        </button>
      </li>
    )
  }

  const byTop = (a, b) => Number(b.top) - Number(a.top)
  const days = view === 'day' ? [from] : dateKeysBetween(from, to).filter((key) => view === 'week' || tasks.some((task) => task.date === key))

  return (
    <div className="narrow">
      <div className="page-header">
        <h1>Planner</h1>
      </div>
      <div className="segmented" role="group" aria-label="Planner view">
        {Object.entries(VIEWS).map(([value, label]) => (
          <button key={value} type="button" className="segmented-option" aria-pressed={view === value} onClick={() => { setView(value); setOffset(0) }}>
            {label}
          </button>
        ))}
      </div>
      <div className={`columns planner-${view}`}>
      <div className="column planner-side">
      <div className="period-nav">
        <button type="button" className="period-nav-button" onClick={() => setOffset(offset - 1)} aria-label="Earlier">
          <ChevronLeftIcon />
        </button>
        <p className="period-nav-range">
          {rangeLabel(view, date, from, to)}
        </p>
        <button type="button" className="period-nav-button" onClick={() => setOffset(offset + 1)} aria-label="Later">
          <ChevronRightIcon />
        </button>
      </div>

      {actionError && <p className="status status-error">{actionError}</p>}
      {priorities.length > 0 && (
        <div className="card review-top">
          <h2>This week’s top {priorities.length}</h2>
          <p className="muted">From your Sunday review</p>
          <ol>
            {priorities.map((priority, index) => (
              <li key={index}>{priority}</li>
            ))}
          </ol>
        </div>
      )}
      </div>

      <div className="column planner-days">
      {view === 'day' && (
        <form className="add-row" onSubmit={handleAdd}>
          <input aria-label="New to-do" placeholder="Add a to-do" maxLength={100} value={title} onChange={(event) => setTitle(event.target.value)} />
          <button type="submit" className="btn btn-primary" disabled={!title.trim()}>
            Add
          </button>
        </form>
      )}
      {loading ? (
        <p className="page-loading">Loading your to-dos…</p>
      ) : error ? (
        <LoadError message={error} />
      ) : tasks.length === 0 && view !== 'week' ? (
        <p className="muted">{view === 'day' ? 'Nothing planned. Add your first to-do.' : 'Nothing planned this month.'}</p>
      ) : (
        days.map((key) => {
          const list = tasks.filter((task) => task.date === key).sort(byTop)
          return (
            <section key={key}>
              {view !== 'day' && <h2 className="section-title">{dayLabel.format(parseDateKey(key))}</h2>}
              {list.length === 0 ? <p className="muted">Nothing planned.</p> : <ul className="card task-list">{list.map(renderTask)}</ul>}
            </section>
          )
        })
      )}
      </div>
      </div>
    </div>
  )
}

export default Planner
