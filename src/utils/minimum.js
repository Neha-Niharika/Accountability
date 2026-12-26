// The "daily minimum": up to three daily goals that alone keep the personal
// streak alive. Pure functions, no React or Firestore.
//
// A goal remembers from which day it was in the minimum (coreSince) and, once
// taken out, the last day it was (coreUntil). Keeping the dates means a change
// made today never rewrites the streak you already had.

export const MAX_MINIMUM_GOALS = 3

export function isInMinimum(goal) {
  return Boolean(goal.coreSince) && !goal.coreUntil
}

// Was the goal part of the minimum on this day?
export function isCoreOn(goal, dateKey) {
  return Boolean(goal.coreSince) && goal.coreSince <= dateKey && (!goal.coreUntil || dateKey <= goal.coreUntil)
}

// The dates to save when a goal is created or edited. `inMinimum` is the form's
// checkbox; only daily goals can be in the minimum.
export function minimumDates({ frequency, inMinimum, coreSince = null, coreUntil = null }, todayKey, yesterdayKey) {
  const wanted = Boolean(inMinimum) && frequency === 'daily'
  if (wanted) {
    // Still in, or taken out only today (a mistap): keep the original start.
    const unbroken = coreSince && (!coreUntil || coreUntil >= yesterdayKey)
    return { coreSince: unbroken ? coreSince : todayKey, coreUntil: null }
  }
  if (coreSince && !coreUntil) return { coreSince, coreUntil: yesterdayKey }
  return { coreSince, coreUntil }
}
