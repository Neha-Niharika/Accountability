// The "daily minimum": up to three daily goals that alone keep the personal
// streak alive. Pure functions, no React or Firestore.
//
// A goal remembers from which day it was in the minimum (coreSince) and, once
// taken out, the last day it was (coreUntil). Spells before a break are kept in
// corePast as 'from/to' strings. Keeping the dates means a change made today
// never rewrites the streak you already had.

export const MAX_MINIMUM_GOALS = 3

export function isInMinimum(goal) {
  return Boolean(goal.coreSince) && !goal.coreUntil
}

// Was the goal part of the minimum on this day?
export function isCoreOn(goal, dateKey) {
  const now = Boolean(goal.coreSince) && goal.coreSince <= dateKey && (!goal.coreUntil || dateKey <= goal.coreUntil)
  return (
    now ||
    (goal.corePast ?? []).some((spell) => {
      const [from, to] = spell.split('/')
      return from <= dateKey && dateKey <= to
    })
  )
}

// The dates to save when a goal is created or edited. `inMinimum` is the form's
// checkbox; only daily goals can be in the minimum.
export function minimumDates({ frequency, inMinimum, coreSince = null, coreUntil = null, corePast = [] }, todayKey, yesterdayKey) {
  // Left out when empty, so goals without a break save as they always did.
  const past = (spells) => (spells.length > 0 ? { corePast: spells.slice(-50) } : {})
  const wanted = Boolean(inMinimum) && frequency === 'daily'
  if (wanted) {
    // Still in, or taken out only today (a mistap): keep the original start.
    const unbroken = coreSince && (!coreUntil || coreUntil >= yesterdayKey)
    if (unbroken) return { coreSince, coreUntil: null, ...past(corePast) }
    // A new spell. The one before it is kept, unless it never lasted a day.
    const kept = coreSince && coreUntil >= coreSince ? [...corePast, `${coreSince}/${coreUntil}`] : corePast
    return { coreSince: todayKey, coreUntil: null, ...past(kept) }
  }
  if (coreSince && !coreUntil) return { coreSince, coreUntil: yesterdayKey, ...past(corePast) }
  return { coreSince, coreUntil, ...past(corePast) }
}
