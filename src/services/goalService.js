// All Firestore calls for goals live here, so pages never talk to Firestore directly.
//
// Data model: users/{uid}/goals/{goalId}
//   { title, description, category, frequency, startDate, endDate, status, createdAt, updatedAt,
//     timesPerWeek, coreSince, coreUntil, corePast? }
// frequency: 'daily', 'weekly' or, only for steps of a big goal, 'once'.
// The last four are missing on goals saved before they existed. coreSince,
// coreUntil and corePast are the daily minimum's dates (utils/minimum.js).
// The goal's `id` is the document ID, so it is not stored as a field.
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'
import { db } from '../firebase/config'
import { addDays, toDateKey } from '../utils/dates'
import { minimumDates } from '../utils/minimum'
import { ensureOnline } from '../utils/network'
import { deleteAllProgress, doneRecord, markGoalDone, undoGoalDone } from './progressService'

function goalsCollection(uid) {
  return collection(db, 'users', uid, 'goals')
}

function goalDoc(uid, goalId) {
  return doc(db, 'users', uid, 'goals', goalId)
}

// The fields a user can edit, cleaned up: strings trimmed, empty end date stored as null.
function toGoalFields(values) {
  const now = new Date()
  return {
    title: values.title.trim(),
    description: values.description.trim(),
    category: values.category,
    frequency: values.frequency,
    startDate: values.startDate,
    endDate: values.endDate || null,
    status: values.status,
    timesPerWeek: values.frequency === 'weekly' ? Number(values.timesPerWeek) : 1,
    ...minimumDates(values, toDateKey(now), toDateKey(addDays(now, -1))),
  }
}

// Firestore document → plain object for React. Timestamps become JS Dates.
function fromSnapshot(snapshot) {
  const data = snapshot.data()
  return {
    id: snapshot.id,
    ...data,
    createdAt: data.createdAt?.toDate() ?? null,
    updatedAt: data.updatedAt?.toDate() ?? null,
  }
}

// Read: all of the user's goals, newest first.
export async function getGoals(uid) {
  const snapshot = await getDocs(query(goalsCollection(uid), orderBy('createdAt', 'desc')))
  return snapshot.docs.map(fromSnapshot)
}

// Read: one goal, or null if it doesn't exist.
export async function getGoal(uid, goalId) {
  const snapshot = await getDoc(goalDoc(uid, goalId))
  return snapshot.exists() ? fromSnapshot(snapshot) : null
}

// Create: returns the new goal's id. Firestore generates the id.
export async function createGoal(uid, values) {
  ensureOnline()
  const ref = await addDoc(goalsCollection(uid), {
    ...toGoalFields(values),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

// Steps of a big goal, as goals that start today; returns their ids. Lists show the
// newest goal first, so the last step is made first.
export async function createSteps(uid, steps, category) {
  const shared = { description: '', category, startDate: toDateKey(new Date()), endDate: '', status: 'active' }
  const ids = []
  try {
    for (const { text, frequency, times } of [...steps].reverse()) {
      ids.push(await createGoal(uid, { ...shared, title: text, frequency, timesPerWeek: times }))
    }
    return ids
  } catch (error) {
    await undoSteps(uid, ids)
    throw error
  }
}

// When saving their big goal failed: left behind, they would be doubled by the next try.
export function undoSteps(uid, ids) {
  return Promise.all(ids.map((id) => deleteGoal(uid, id).catch(() => {})))
}

// Update: createdAt is never sent, so it can't change.
export async function updateGoal(uid, goalId, values) {
  ensureOnline()
  await updateDoc(goalDoc(uid, goalId), {
    ...toGoalFields(values),
    updatedAt: serverTimestamp(),
  })
}

// Finish a goal, or start it again. A one-time goal that is open again isn't done, so
// its tick goes first.
export async function setGoalStatus(uid, goal, status) {
  ensureOnline()
  if (goal.frequency === 'once' && status === 'active') await deleteAllProgress(uid, goal.id)
  await updateDoc(goalDoc(uid, goal.id), { status, updatedAt: serverTimestamp() })
}

// Tick or untick a goal for one day. A one-time goal is finished by its tick: the batch
// saves both or neither.
export async function setGoalTick(uid, goal, dateKey, done) {
  if (goal.frequency !== 'once') return (done ? markGoalDone : undoGoalDone)(uid, goal.id, dateKey)
  if (!done) return setGoalStatus(uid, goal, 'active')
  ensureOnline()
  const batch = writeBatch(db)
  batch.set(...doneRecord(uid, goal.id, dateKey))
  batch.update(goalDoc(uid, goal.id), { status: 'completed', updatedAt: serverTimestamp() })
  await batch.commit()
}

// Delete: progress records first, then the goal. If it fails part-way,
// the goal still exists and the user can simply try again.
export async function deleteGoal(uid, goalId) {
  ensureOnline()
  await deleteAllProgress(uid, goalId)
  await deleteDoc(goalDoc(uid, goalId))
}

export function getFirestoreErrorMessage(error) {
  switch (error?.code) {
    case 'permission-denied':
      return 'You don’t have permission to do that. Try signing in again, and check the Firestore rules are published.'
    case 'unauthenticated':
      return 'Your session has expired. Please sign in again.'
    case 'unavailable':
      return 'You’re offline or the connection failed. Check your internet and try again.'
    case 'not-found':
      return 'This goal no longer exists.'
    default:
      return 'Something went wrong. Please try again.'
  }
}
