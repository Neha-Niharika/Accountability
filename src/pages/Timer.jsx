// Focus timer: flip-style clock, breaks, and today's finished sessions.
import Select from '../components/Select'
import { useAuth } from '../hooks/useAuth'
import { useGoals } from '../hooks/useGoals'
import { useLoad } from '../hooks/useLoad'
import { useTimer } from '../hooks/useTimer'
import { useToday } from '../hooks/useToday'
import { getSessions } from '../services/sessionService'
import { formatDateKey, toDateKey } from '../utils/dates'
import { isGoalDueOn } from '../utils/progress'
import {
  DAILY_SESSION_GOAL,
  formatClock,
  MODES,
  PRESETS,
  SESSIONS_PER_LONG_BREAK,
} from '../utils/timer'

function Timer() {
  const { user } = useAuth()
  const todayKey = toDateKey(useToday())
  const timer = useTimer()
  const { goals } = useGoals(user.uid)
  const {
    data: sessions,
    loading,
    error,
  } = useLoad(`sessions|${user.uid}|${todayKey}|${timer.saved}`, () => getSessions(user.uid, todayKey, todayKey), [])

  const choices = goals.filter((goal) => isGoalDueOn(goal, todayKey))
  const minutes = sessions.reduce((sum, session) => sum + session.minutes, 0)
  const clock = formatClock(timer.left)
  const inCycle = timer.rounds % SESSIONS_PER_LONG_BREAK

  function chooseGoal(event) {
    const goal = choices.find((choice) => choice.id === event.target.value)
    timer.setOptions({ goalId: goal?.id ?? null, label: goal?.title ?? 'Focus' })
  }

  return (
    <>
      <div className="page-header">
        <h1>Focus timer</h1>
      </div>

      {timer.message && !timer.ask && (
        <p className="status status-info page-status" role="status">
          {timer.message}
        </p>
      )}
      {timer.ask && (
        <section className="card tick-question" role="status">
          <p>
            {timer.message} Tick <strong>{timer.ask.title}</strong> for {timer.ask.date === todayKey ? 'today' : formatDateKey(timer.ask.date)}?
          </p>
          <button type="button" className="btn btn-dark btn-small" onClick={() => timer.answer(true)}>
            Tick it
          </button>
          <button type="button" className="btn btn-secondary btn-small" onClick={() => timer.answer(false)}>
            Not yet
          </button>
        </section>
      )}
      {timer.pending.length > 0 && (
        <button type="button" className="btn btn-secondary btn-block timer-retry" onClick={timer.retry}>
          Save {timer.pending.length} unsaved session{timer.pending.length === 1 ? '' : 's'}
        </button>
      )}

      <div className="segmented" role="group" aria-label="Timer mode">
        {Object.entries(MODES).map(([mode, label]) => (
          <button
            key={mode}
            type="button"
            className="segmented-option"
            aria-pressed={timer.mode === mode}
            onClick={() => timer.reset(mode)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Three columns on a desktop, one on a phone. */}
      <div className="columns timer-columns">
      <div className="column">
      <section className="card clock-card">
        <div className="clock" role="timer" aria-label={`${clock} left`}>
          {[...clock].map((digit, index) =>
            digit === ':' ? (
              <span key="colon" className="clock-colon" aria-hidden="true">
                :
              </span>
            ) : (
              // A new key when the digit changes replays the flip.
              <span key={`${index}-${digit}`} className="clock-digit" aria-hidden="true">
                {digit}
              </span>
            ),
          )}
        </div>
        <div className="clock-dots" aria-label={`${inCycle} of ${SESSIONS_PER_LONG_BREAK} sessions before a long break`}>
          {Array.from({ length: SESSIONS_PER_LONG_BREAK }, (_, index) => (
            <span key={index} className={index < inCycle ? 'clock-dot-on' : ''} />
          ))}
        </div>
      </section>

      <button type="button" className="btn btn-primary btn-block" onClick={timer.startPause}>
        {timer.running ? 'Pause' : timer.started ? 'Resume' : 'Start'}
      </button>
      <div className="timer-actions">
        <button type="button" className="btn btn-secondary" onClick={() => timer.reset()}>
          Reset
        </button>
        <button type="button" className="btn btn-secondary" onClick={timer.skip}>
          Skip
        </button>
        {timer.mode === 'focus' && timer.started && (
          <button type="button" className="btn btn-secondary" onClick={timer.stopEarly}>
            Stop and log
          </button>
        )}
      </div>

      </div>

      <div className="column">
      <div className="card timer-settings">
        <div className="form-field">
          <label htmlFor="timer-goal">Working on</label>
          <Select id="timer-goal" value={timer.goalId ?? ''} onChange={chooseGoal}>
            <option value="">Nothing in particular</option>
            {choices.map((goal) => (
              <option key={goal.id} value={goal.id}>
                {goal.title}
              </option>
            ))}
          </Select>
        </div>
        <p className="muted">Choose a goal to tick it here when the time is up.</p>
        <div className="segmented" role="group" aria-label="Focus and break minutes">
          {PRESETS.map((preset, index) => (
            <button
              key={preset.name}
              type="button"
              className="segmented-option"
              aria-pressed={timer.preset === index}
              onClick={() => timer.reset('focus', index)}
            >
              {preset.name}
            </button>
          ))}
        </div>
        <label className="check-field">
          <input type="checkbox" checked={timer.sound} onChange={(event) => timer.setOptions({ sound: event.target.checked })} />
          <span>Sound when time is up</span>
        </label>
        <label className="check-field">
          <input type="checkbox" checked={timer.auto} onChange={(event) => timer.setOptions({ auto: event.target.checked })} />
          <span>Start the next one by itself</span>
        </label>
      </div>
      </div>

      <div className="column">
      <h2 className="section-title">Today</h2>
      {loading ? (
        <p className="muted">Loading your sessions…</p>
      ) : error ? (
        <p className="status status-error">{error}</p>
      ) : (
        <div className="card">
          <p className="today-summary-count">
            {minutes} focus minutes · {sessions.length} of {DAILY_SESSION_GOAL} sessions
          </p>
          <ul className="history-list">
            {sessions.map((session) => (
              <li key={session.id}>
                <span>{session.label}</span>
                <span className="muted">{session.minutes} min</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      </div>
      </div>
    </>
  )
}

export default Timer
