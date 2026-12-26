// The daily win: finish your daily minimum and get 30 minutes off, with a
// countdown. It is only remembered in this browser, and blocks no other app.
import { useEffect, useState } from 'react'
import { formatClock } from '../utils/timer'

export const WIN_MINUTES = 30
const CHOICES = [
  ['scroll', '📱 Scroll social media'],
  ['watch', '🎬 Watch an episode or a movie'],
]

function read(key, todayKey) {
  try {
    const win = JSON.parse(localStorage.getItem(key))
    return win?.date === todayKey ? win : null
  } catch {
    return null
  }
}

function DailyWin({ uid, todayKey, earned, onStart }) {
  const key = `daily-win:${uid}`
  const [win, setWin] = useState(() => read(key, todayKey))
  const [now, setNow] = useState(() => Date.now())
  const taken = win?.date === todayKey ? win : null
  const left = taken ? Math.max(0, Math.ceil((taken.endAt - now) / 1000)) : 0

  useEffect(() => {
    if (left === 0) return
    const interval = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(interval)
  }, [left])

  function start(event) {
    const choice = event.currentTarget.value
    const started = Date.now()
    const next = { date: todayKey, choice, endAt: started + WIN_MINUTES * 60 * 1000 }
    localStorage.setItem(key, JSON.stringify(next))
    setNow(started)
    setWin(next)
    onStart()
  }

  if (taken) {
    return (
      <div className="card daily-win">
        <strong>{left > 0 ? CHOICES.find(([value]) => value === taken.choice)?.[1] : 'Time’s up. Nicely earned.'}</strong>
        {left > 0 && <p className="daily-win-clock">{formatClock(left)}</p>}
      </div>
    )
  }

  return (
    <div className="card daily-win">
      <strong>{earned ? `🎉 You earned ${WIN_MINUTES} minutes off` : `🔒 Today’s win: ${WIN_MINUTES} minutes off`}</strong>
      <p className="muted">
        {earned
          ? 'A movie runs longer than that, so start one only if you can pause it.'
          : 'Finish your daily minimum to unlock scrolling or an episode.'}
      </p>
      {earned &&
        CHOICES.map(([value, label]) => (
          <button key={value} type="button" className="btn btn-secondary btn-block" value={value} onClick={start}>
            {label}
          </button>
        ))}
    </div>
  )
}

export default DailyWin
