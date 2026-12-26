// The focus timer's numbers. Pure functions, no React or Firestore.
export const MODES = { focus: 'Focus', short: 'Short break', long: 'Long break' }

// Minutes of focus, short break and long break.
export const PRESETS = [
  { name: '25 / 5', focus: 25, short: 5, long: 15 },
  { name: '50 / 10', focus: 50, short: 10, long: 30 },
  { name: '15 / 3', focus: 15, short: 3, long: 9 },
]

export const SESSIONS_PER_LONG_BREAK = 4
export const DAILY_SESSION_GOAL = 4
// Stopping earlier than this records nothing.
export const MIN_LOGGED_MINUTES = 5
// This much focus on one goal in a day ticks it.
export const MINUTES_TO_TICK = 45

export function secondsFor(preset, mode) {
  return PRESETS[preset][mode] * 60
}

// After focus comes a break (a long one every fourth time), then focus again.
export function nextMode(mode, rounds) {
  if (mode !== 'focus') return 'focus'
  return rounds % SESSIONS_PER_LONG_BREAK === 0 ? 'long' : 'short'
}

// 1500 → '25:00'
export function formatClock(seconds) {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}
