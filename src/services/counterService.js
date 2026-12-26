// All Firestore calls for counter goals.
//
// Data model: users/{uid}/counters/{id}
//   { name, mark, unit, step, target, period, periodKey, count }
// `count` belongs to the day, week or month named by `periodKey`.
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

export async function saveCounter(uid, { id, ...counter }) {
  ensureOnline()
  await setDoc(doc(countersCollection(uid), id), counter)
}

export async function deleteCounter(uid, counterId) {
  ensureOnline()
  await deleteDoc(doc(countersCollection(uid), counterId))
}
