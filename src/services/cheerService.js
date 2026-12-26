// Nudges (a reminder) and cheers (well done) between group members.
//
// Data model: groups/{groupId}/cheers/{date}_{from}_{to}_{kind}
//   { from, fromName, to, kind, line, date }
// The ID allows one of each kind per friend per day. There are no push
// notifications: a friend sees it next time they open the group.
import { collection, doc, getDocs, query, setDoc, where } from 'firebase/firestore'
import { db } from '../firebase/config'
import { ensureOnline } from '../utils/network'

export const CHEER_LINES = {
  nudge: ['Still time today. You’ve got this.', 'Do one with me?', 'Your streak is waiting for you.'],
  cheer: ['Brilliant work today!', 'You’re on a roll.', 'Proud of you. Keep going.'],
}

const cheers = (groupId) => collection(db, 'groups', groupId, 'cheers')

export async function getCheers(groupId, dateKey) {
  const snapshot = await getDocs(query(cheers(groupId), where('date', '==', dateKey)))
  return snapshot.docs.map((cheer) => ({ id: cheer.id, ...cheer.data() }))
}

export async function sendCheer(groupId, { from, fromName, to, kind, line, date }) {
  ensureOnline()
  const id = `${date}_${from}_${to}_${kind}`
  await setDoc(doc(cheers(groupId), id), { from, fromName, to, kind, line, date })
  return { id, from, fromName, to, kind, line, date }
}
