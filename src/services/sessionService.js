// Firestore calls for finished focus sessions.
//
// Data model: users/{uid}/sessions/{id}  { date, label, goalId, minutes, createdAt }
// `label` keeps the goal's title, so the record still reads well if the goal
// is deleted later.
import { addDoc, collection, getDocs, query, serverTimestamp, where } from 'firebase/firestore'
import { db } from '../firebase/config'
import { ensureOnline } from '../utils/network'

function sessionsCollection(uid) {
  return collection(db, 'users', uid, 'sessions')
}

export async function addSession(uid, { date, label, goalId, minutes }) {
  ensureOnline()
  await addDoc(sessionsCollection(uid), { date, label, goalId, minutes, createdAt: serverTimestamp() })
}

export async function getSessions(uid, fromKey, toKey) {
  const snapshot = await getDocs(query(sessionsCollection(uid), where('date', '>=', fromKey), where('date', '<=', toKey)))
  return snapshot.docs.map((session) => ({ id: session.id, ...session.data() }))
}
