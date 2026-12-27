// Which version of the tutorial you have seen.
//
// Data model: users/{uid}/settings/tutorial   { seen }
// A copy stays in localStorage, so the tutorial doesn't come back if saving
// to the account failed.
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { db } from '../firebase/config'
import { ensureOnline } from '../utils/network'

const tutorialDoc = (uid) => doc(db, 'users', uid, 'settings', 'tutorial')
const localKey = (uid) => `tutorial-seen:${uid}`

// `latest` is the newest version there is: if this browser has seen it, there is
// no need to ask. A slow or failed answer counts as seen, so Home never jumps
// away late or replays the tutorial; it is asked again on the next visit.
export async function getSeenTutorial(uid, latest) {
  const local = Number(localStorage.getItem(localKey(uid))) || 0
  if (local >= latest) return local
  try {
    const giveUp = new Promise((_, reject) => setTimeout(reject, 3000))
    const snapshot = await Promise.race([getDoc(tutorialDoc(uid)), giveUp])
    return Math.max(local, snapshot.data()?.seen ?? 0)
  } catch {
    return latest
  }
}

export async function markTutorialSeen(uid, seen) {
  localStorage.setItem(localKey(uid), String(seen))
  ensureOnline()
  await setDoc(tutorialDoc(uid), { seen })
}
