// All Firestore calls for counter goals.
//
// Data model: users/{uid}/counters/{id}
//   { name, mark, unit, step, target, period, since, days }
// `days` maps a date ('YYYY-MM-DD') to the amount added that day.
import { collection, deleteDoc, doc, getDocs, setDoc } from 'firebase/firestore'
import { db } from '../firebase/config'
import { ensureOnline } from '../utils/network'

function countersCollection(uid) {
  return collection(db, 'users', uid, 'counters')
}

export async function getCounters(uid) {
  const snapshot = await getDocs(countersCollection(uid))
  return snapshot.docs.map((counter) => ({ id: counter.id, ...counter.data() }))
}

// Writes one day, leaving the other days as they are on the server, so a page
// open on another device can't wipe them.
export async function saveCounterDay(uid, counter, dateKey, amount) {
  ensureOnline()
  const { name, mark, unit, step, target, period, since } = counter
  await setDoc(
    doc(countersCollection(uid), counter.id),
    { name, mark, unit, step, target, period, since, days: { [dateKey]: amount } },
    { merge: true },
  )
}

export async function deleteCounter(uid, counterId) {
  ensureOnline()
  await deleteDoc(doc(countersCollection(uid), counterId))
}
