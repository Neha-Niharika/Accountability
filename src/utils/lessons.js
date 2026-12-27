// What the evening check-in asks about a missed task.
export const MISSED_REASONS = ['Not enough time', 'Too tired', 'Forgot', 'Got distracted', 'Unwell', 'Something else']

// Each one needs a reason and one thing to do differently. That one thing is
// asked once a day, so all of a day's misses share it.
export function isLessonComplete(lesson) {
  return Boolean(lesson?.reason && lesson.next?.trim())
}
