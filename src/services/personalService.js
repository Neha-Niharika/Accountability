// Firestore calls for your private extras. Only you can read any of these.
//
// Data model, under users/{uid}:
//   settings/profile     { sex }                      'female' | 'male' | 'unsaid'
//   tasks/{id}           { title, date, top, done }   planner to-dos
//   plans/{id}           { title, month, weekly, done, goalIds, createdAt,
//                          endDate?, rewards?, claimed? }
//                        goalIds: its steps, which are ordinary goals
//                        weekly, done: only used by plans made before weekly steps were
//                        goals: their texts, and { <monday>: [indexes of those done] }
//                        rewards: texts for 25, 50, 75 and 100 percent
//                        claimed: the percent marks already enjoyed
//   vision/{id}          { title, theme, planId?, createdAt }
//                        planId: the big goal this picture belongs to
//   periods/{start}      { start, end }
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore'
import { db } from '../firebase/config'
import { ensureOnline } from '../utils/network'

const col = (uid, name) => collection(db, 'users', uid, name)
const rows = (snapshot) => snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))

// Firestore returns documents in ID order, which is random for generated IDs.
const oldestFirst = (a, b) => (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0)

async function add(uid, name, data) {
  ensureOnline()
  const ref = await addDoc(col(uid, name), data)
  return { id: ref.id, ...data }
}

export async function removeItem(uid, name, id) {
  ensureOnline()
  await deleteDoc(doc(col(uid, name), id))
}

export async function getSex(uid) {
  const snapshot = await getDoc(doc(col(uid, 'settings'), 'profile'))
  return snapshot.data()?.sex ?? null
}

export async function saveSex(uid, sex) {
  ensureOnline()
  await setDoc(doc(col(uid, 'settings'), 'profile'), { sex })
}

export async function getTasks(uid, fromKey, toKey) {
  return rows(await getDocs(query(col(uid, 'tasks'), where('date', '>=', fromKey), where('date', '<=', toKey))))
}

// To-dos have no creation time, so the ID starts with one: the order added.
export async function addTask(uid, title, date) {
  ensureOnline()
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const task = { title: title.trim(), date, top: false, done: false }
  await setDoc(doc(col(uid, 'tasks'), id), task)
  return { id, ...task }
}

export async function updateTask(uid, id, change) {
  ensureOnline()
  await updateDoc(doc(col(uid, 'tasks'), id), change)
}

export const getPlans = async (uid) => rows(await getDocs(col(uid, 'plans'))).sort(oldestFirst)

export const addPlan = (uid, { title, month, goalIds }) =>
  add(uid, 'plans', { title, month, goalIds, weekly: [], done: {}, createdAt: serverTimestamp() })

export async function savePlanDone(uid, id, done) {
  ensureOnline()
  await updateDoc(doc(col(uid, 'plans'), id), { done })
}

// `change` is { endDate, rewards }, { claimed } or, from "Edit steps", { month, goalIds }.
export async function savePlan(uid, id, change) {
  ensureOnline()
  await updateDoc(doc(col(uid, 'plans'), id), change)
}

export const getVision = async (uid) => rows(await getDocs(col(uid, 'vision'))).sort(oldestFirst)

export const addVisionCard = (uid, title, theme, planId) =>
  add(uid, 'vision', { title: title.trim(), theme, ...(planId && { planId }), createdAt: serverTimestamp() })

export async function linkVisionCard(uid, cardId, planId) {
  ensureOnline()
  await updateDoc(doc(col(uid, 'vision'), cardId), { planId })
}

export const getPeriods = async (uid) => rows(await getDocs(col(uid, 'periods')))

export async function addPeriod(uid, start, end) {
  ensureOnline()
  await setDoc(doc(col(uid, 'periods'), start), { start, end })
  return { id: start, start, end }
}
