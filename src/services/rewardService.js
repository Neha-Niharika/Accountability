// All Firestore calls for your reward list.
//
// Data model: users/{uid}/rewardItems/{id}
//   { name, cost, days, startedOn, claims, createdAt }
// `days` is how many good days it needs, counted from `startedOn`. Claiming it
// draws a new number and starts counting again. No money is moved anywhere.
import { addDoc, collection, deleteDoc, doc, getDocs, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from '../firebase/config'
import { ensureOnline } from '../utils/network'
import { drawDays } from '../utils/rewards'

function rewardsCollection(uid) {
  return collection(db, 'users', uid, 'rewardItems')
}

export async function getRewards(uid) {
  const snapshot = await getDocs(rewardsCollection(uid))
  // Oldest first; ID order is random.
  return snapshot.docs
    .map((reward) => ({ id: reward.id, ...reward.data() }))
    .sort((a, b) => (a.createdAt?.toMillis() ?? 0) - (b.createdAt?.toMillis() ?? 0))
}

export async function addReward(uid, { name, cost }, todayKey) {
  ensureOnline()
  const reward = { name: name.trim(), cost: Number(cost), days: drawDays(Number(cost)), startedOn: todayKey, claims: 0 }
  const ref = await addDoc(rewardsCollection(uid), { ...reward, createdAt: serverTimestamp() })
  return { id: ref.id, ...reward }
}

// `tomorrowKey`, so that today's ticks aren't counted twice.
export async function claimReward(uid, reward, tomorrowKey) {
  ensureOnline()
  const change = { days: drawDays(reward.cost), startedOn: tomorrowKey, claims: reward.claims + 1 }
  await updateDoc(doc(rewardsCollection(uid), reward.id), change)
  return { ...reward, ...change }
}

export async function deleteReward(uid, rewardId) {
  ensureOnline()
  await deleteDoc(doc(rewardsCollection(uid), rewardId))
}
