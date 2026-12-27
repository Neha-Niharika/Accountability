// Firestore calls for the evening check-in and the Sunday review.
//
// Data model:
//   users/{uid}/dailyCheckins/{date}       { date, note, done, missed, lessons, updatedAt }
//     lessons: [{ title, reason, next }] for what was missed; `next` is the same for the whole day
//   users/{uid}/weeklyReviews/{monday}     { weekStart, priorities, goodDays, missedDays,
//                                            focusMinutes, updatedAt }
import { collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, where } from 'firebase/firestore'
import { db } from '../firebase/config'
import { ensureOnline } from '../utils/network'

function checkinDoc(uid, dateKey) {
  return doc(db, 'users', uid, 'dailyCheckins', dateKey)
}

function reviewDoc(uid, weekStartKey) {
  return doc(db, 'users', uid, 'weeklyReviews', weekStartKey)
}

export async function hasCheckin(uid, dateKey) {
  return (await getDoc(checkinDoc(uid, dateKey))).exists()
}

// Today's saved answers, or null.
export async function getCheckin(uid, dateKey) {
  const snapshot = await getDoc(checkinDoc(uid, dateKey))
  return snapshot.exists() ? snapshot.data() : null
}

export async function saveCheckin(uid, dateKey, { note, done, missed, lessons }) {
  ensureOnline()
  await setDoc(checkinDoc(uid, dateKey), { date: dateKey, note: note.trim(), done, missed, lessons, updatedAt: serverTimestamp() })
}

export async function getCheckins(uid, fromKey, toKey) {
  const checkins = collection(db, 'users', uid, 'dailyCheckins')
  const snapshot = await getDocs(query(checkins, where('date', '>=', fromKey), where('date', '<=', toKey)))
  return snapshot.docs.map((checkin) => checkin.data())
}

export async function getReview(uid, weekStartKey) {
  const snapshot = await getDoc(reviewDoc(uid, weekStartKey))
  return snapshot.exists() ? snapshot.data() : null
}

export async function saveReview(uid, weekStartKey, { priorities, goodDays, missedDays, focusMinutes }) {
  ensureOnline()
  await setDoc(reviewDoc(uid, weekStartKey), {
    weekStart: weekStartKey,
    priorities: priorities.map((text) => text.trim()),
    goodDays,
    missedDays,
    focusMinutes,
    updatedAt: serverTimestamp(),
  })
}
