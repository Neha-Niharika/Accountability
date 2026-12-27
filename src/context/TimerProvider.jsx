// The focus timer lives above the pages, so it keeps running while you move
// around. It is remembered in localStorage, so it also survives a reload.
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { getFirestoreErrorMessage } from '../services/goalService'
import { markGoalDone } from '../services/progressService'
import { addSession, getSessions } from '../services/sessionService'
import { toDateKey } from '../utils/dates'
import { MIN_LOGGED_MINUTES, MINUTES_TO_TICK, nextMode, secondsFor } from '../utils/timer'
import { TimerContext } from './TimerContext'

const START = {
  preset: 0,
  mode: 'focus',
  left: secondsFor(0, 'focus'),
  endAt: null, // when a running timer ends, in milliseconds
  rounds: 0,
  goalId: null,
  label: 'Focus',
  sound: true,
  auto: false,
  pending: [], // finished sessions not saved yet
  hidden: false, // the clock at the top of the other pages was closed
}

function read(key) {
  try {
    return { ...START, ...JSON.parse(localStorage.getItem(key)) }
  } catch {
    return START
  }
}

function beep() {
  const Audio = window.AudioContext
  if (!Audio) return
  const audio = new Audio()
  const tone = audio.createOscillator()
  const volume = audio.createGain()
  tone.frequency.value = 660
  volume.gain.setValueAtTime(0.2, audio.currentTime)
  volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 1)
  tone.connect(volume)
  volume.connect(audio.destination)
  tone.start()
  tone.stop(audio.currentTime + 1)
}

export function TimerProvider({ children }) {
  const { user } = useAuth()
  const key = `timer:${user.uid}`
  const [timer, setTimer] = useState(() => read(key))
  const [now, setNow] = useState(() => Date.now())
  const [message, setMessage] = useState('')
  // Goes up after each save, so pages know to reload their sessions.
  const [saved, setSaved] = useState(0)
  const [ticked, setTicked] = useState(null)
  const saving = useRef(false)

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(timer))
  }, [key, timer])

  const left = timer.endAt ? Math.max(0, Math.ceil((timer.endAt - now) / 1000)) : timer.left

  function session(minutes, date) {
    return { date, minutes, goalId: timer.goalId, label: timer.label }
  }

  // Save sessions, then tick the goal once the day's focus on it is enough.
  async function save(sessions) {
    if (saving.current || sessions.length === 0) return
    saving.current = true
    try {
      for (const entry of sessions) {
        await addSession(user.uid, entry)
        setTimer((previous) => ({ ...previous, pending: previous.pending.filter((other) => other !== entry) }))
        setMessage(`${entry.minutes} focus minutes added.`)
        if (entry.goalId) {
          const sameDay = await getSessions(user.uid, entry.date, entry.date)
          const minutes = sameDay.filter((other) => other.goalId === entry.goalId).reduce((sum, other) => sum + other.minutes, 0)
          if (minutes >= MINUTES_TO_TICK) {
            // Already ticked, or the goal isn't running that day: nothing to do.
            await markGoalDone(user.uid, entry.goalId, entry.date)
              .then(() => {
                setTicked({ goalId: entry.goalId, date: entry.date })
                setMessage(`${entry.label} ticked for the day.`)
              })
              .catch(() => {})
          }
        }
        setSaved((count) => count + 1)
      }
    } catch (firestoreError) {
      setMessage(getFirestoreErrorMessage(firestoreError))
    } finally {
      saving.current = false
    }
  }

  function record(minutes, date) {
    const entry = session(minutes, date)
    setTimer((previous) => ({ ...previous, pending: [...previous.pending, entry] }))
    save([...timer.pending, entry])
  }

  function finish() {
    // Another open tab may have handled this already.
    const stored = read(key)
    if (stored.endAt !== timer.endAt) return setTimer(stored)

    const focus = timer.mode === 'focus'
    const rounds = focus ? timer.rounds + 1 : timer.rounds
    const mode = nextMode(timer.mode, rounds)
    const length = secondsFor(timer.preset, mode)
    const next = { ...timer, mode, rounds, left: length, endAt: timer.auto ? Date.now() + length * 1000 : null }
    localStorage.setItem(key, JSON.stringify(next))
    setTimer(next)
    if (timer.sound) beep()
    if (focus) record(secondsFor(timer.preset, 'focus') / 60, toDateKey(new Date(timer.endAt)))
    else setMessage('Break over.')
  }

  useEffect(() => {
    if (!timer.endAt) return
    const interval = setInterval(() => {
      setNow(Date.now())
      if (Date.now() >= timer.endAt) finish()
    }, 500)
    return () => clearInterval(interval)
  })

  const change = (values) => setTimer((previous) => ({ ...previous, ...values }))

  function reset(mode = timer.mode, preset = timer.preset) {
    change({ mode, preset, left: secondsFor(preset, mode), endAt: null })
  }

  const value = {
    ...timer,
    left,
    running: Boolean(timer.endAt),
    started: left < secondsFor(timer.preset, timer.mode),
    message,
    saved,
    ticked,
    startPause() {
      setMessage('')
      setNow(Date.now())
      change(timer.endAt ? { endAt: null, left } : { endAt: Date.now() + timer.left * 1000, hidden: false })
    },
    reset,
    skip: () => reset(timer.mode === 'focus' ? 'short' : 'focus'),
    stopEarly() {
      const minutes = Math.floor((secondsFor(timer.preset, 'focus') - left) / 60)
      reset('focus')
      if (minutes < MIN_LOGGED_MINUTES) return setMessage(`Under ${MIN_LOGGED_MINUTES} minutes isn’t counted.`)
      record(minutes, toDateKey(new Date()))
    },
    retry: () => save(timer.pending),
    setOptions: change,
  }

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>
}
