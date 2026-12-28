// Firestore Security Rules tests. They run against the local Firestore
// emulator, never the real database. Run with: npm run test:rules
//
// Each test acts as a signed-in user ("alice" or "bob") or a signed-out
// visitor, and checks the rules allow (assertSucceeds) or block (assertFails).
import { readFileSync } from 'node:fs'
import { after, before, beforeEach, describe, test } from 'node:test'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing'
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
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'

let testEnv

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-accountability',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})

after(async () => {
  await testEnv.cleanup()
})

beforeEach(async () => {
  await testEnv.clearFirestore()
})

function db(uid) {
  return testEnv.authenticatedContext(uid, { email: `${uid}@example.com` }).firestore()
}

function signedOutDb() {
  return testEnv.unauthenticatedContext().firestore()
}

function validGoal(overrides = {}) {
  return {
    title: 'Run 5k',
    description: '',
    category: 'Fitness',
    frequency: 'daily',
    startDate: '2026-10-01',
    endDate: null,
    status: 'active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  }
}

// Creates a goal for alice with rules switched off, so tests can start from known data.
async function seedGoal(goalId, overrides = {}) {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), `users/alice/goals/${goalId}`), validGoal(overrides))
  })
}

function progressDoc(firestore, goalId, date) {
  return doc(firestore, `users/alice/goals/${goalId}/progress/${date}`)
}

function progress(date) {
  return { date, completedAt: serverTimestamp() }
}

describe('user profile', () => {
  test('owner can create a valid profile', async () => {
    await assertSucceeds(
      setDoc(doc(db('alice'), 'users/alice'), {
        name: 'Alice',
        email: 'alice@example.com',
        createdAt: serverTimestamp(),
      }),
    )
  })

  test('cannot save an email different from the signed-in one', async () => {
    await assertFails(
      setDoc(doc(db('alice'), 'users/alice'), {
        name: 'Alice',
        email: 'someone@else.com',
        createdAt: serverTimestamp(),
      }),
    )
  })

  test('cannot add extra fields such as isAdmin', async () => {
    await assertFails(
      setDoc(doc(db('alice'), 'users/alice'), {
        name: 'Alice',
        email: 'alice@example.com',
        createdAt: serverTimestamp(),
        isAdmin: true,
      }),
    )
  })

  test('another user cannot read the profile', async () => {
    await assertFails(getDoc(doc(db('bob'), 'users/alice')))
  })

  test('signed-out visitors cannot read anything', async () => {
    await assertFails(getDoc(doc(signedOutDb(), 'users/alice')))
  })
})

describe('goals', () => {
  test('owner can create a valid goal', async () => {
    await assertSucceeds(addDoc(collection(db('alice'), 'users/alice/goals'), validGoal()))
  })

  test('owner can list goals newest first', async () => {
    await seedGoal('g1')
    await assertSucceeds(
      getDocs(query(collection(db('alice'), 'users/alice/goals'), orderBy('createdAt', 'desc'))),
    )
  })

  test('another user cannot read, edit or delete the goal', async () => {
    await seedGoal('g1')
    const bobGoal = doc(db('bob'), 'users/alice/goals/g1')
    await assertFails(getDoc(bobGoal))
    await assertFails(updateDoc(bobGoal, { title: 'Hacked', updatedAt: serverTimestamp() }))
    await assertFails(deleteDoc(bobGoal))
  })

  test('another user cannot create goals under your account', async () => {
    await assertFails(addDoc(collection(db('bob'), 'users/alice/goals'), validGoal()))
  })

  test('rejects invalid goals', async () => {
    const goals = collection(db('alice'), 'users/alice/goals')
    await assertFails(addDoc(goals, validGoal({ title: '' })))
    await assertFails(addDoc(goals, validGoal({ title: 'x'.repeat(101) })))
    await assertFails(addDoc(goals, validGoal({ category: 'Gaming' })))
    await assertFails(addDoc(goals, validGoal({ frequency: 'monthly' })))
    await assertFails(addDoc(goals, validGoal({ status: 'archived' })))
    await assertFails(addDoc(goals, validGoal({ startDate: 'tomorrow' })))
    await assertFails(addDoc(goals, validGoal({ endDate: '2026-09-01' })))
    await assertFails(addDoc(goals, validGoal({ isAdmin: true })))
  })

  test('a step of a big goal can be a one-time goal', async () => {
    await assertSucceeds(addDoc(collection(db('alice'), 'users/alice/goals'), validGoal({ frequency: 'once', timesPerWeek: 1 })))
  })

  test('weekly count and daily minimum dates are optional but checked', async () => {
    const goals = collection(db('alice'), 'users/alice/goals')
    const extra = { timesPerWeek: 3, coreSince: '2026-10-01', coreUntil: null }
    await assertSucceeds(addDoc(goals, validGoal(extra)))
    await assertFails(addDoc(goals, validGoal({ timesPerWeek: 0 })))
    await assertFails(addDoc(goals, validGoal({ timesPerWeek: 8 })))
    await assertFails(addDoc(goals, validGoal({ timesPerWeek: '3' })))
    await assertFails(addDoc(goals, validGoal({ coreSince: 'today' })))
    await assertFails(addDoc(goals, validGoal({ coreUntil: 5 })))
    await assertSucceeds(addDoc(goals, validGoal({ corePast: ['2026-01-01/2026-03-31'] })))
    await assertFails(addDoc(goals, validGoal({ corePast: 'January' })))
  })

  test('a goal saved without the new fields can be given them', async () => {
    await seedGoal('g1')
    await assertSucceeds(
      updateDoc(doc(db('alice'), 'users/alice/goals/g1'), {
        timesPerWeek: 2,
        coreSince: '2026-10-05',
        coreUntil: null,
        updatedAt: serverTimestamp(),
      }),
    )
  })

  test('createdAt must be the server time', async () => {
    await assertFails(
      addDoc(collection(db('alice'), 'users/alice/goals'), validGoal({ createdAt: new Date('2020-01-01') })),
    )
  })

  test('owner can update fields and status', async () => {
    await seedGoal('g1')
    const goal = doc(db('alice'), 'users/alice/goals/g1')
    await assertSucceeds(updateDoc(goal, { title: 'Run 10k', updatedAt: serverTimestamp() }))
    await assertSucceeds(updateDoc(goal, { status: 'completed', updatedAt: serverTimestamp() }))
  })

  test('createdAt cannot be changed', async () => {
    await seedGoal('g1')
    await assertFails(
      updateDoc(doc(db('alice'), 'users/alice/goals/g1'), {
        createdAt: new Date('2020-01-01'),
        updatedAt: serverTimestamp(),
      }),
    )
  })

  test('owner can delete a goal', async () => {
    await seedGoal('g1')
    await assertSucceeds(deleteDoc(doc(db('alice'), 'users/alice/goals/g1')))
  })
})

describe('progress', () => {
  test('owner can mark a goal done and undo it', async () => {
    await seedGoal('g1')
    const record = progressDoc(db('alice'), 'g1', '2026-10-28')
    await assertSucceeds(setDoc(record, progress('2026-10-28')))
    await assertSucceeds(deleteDoc(record))
  })

  test('the same date cannot be recorded twice', async () => {
    await seedGoal('g1')
    const record = progressDoc(db('alice'), 'g1', '2026-10-28')
    await assertSucceeds(setDoc(record, progress('2026-10-28')))
    await assertFails(setDoc(record, progress('2026-10-28')))
  })

  test('a one-time goal is ticked and finished together, and opened again', async () => {
    await seedGoal('g1', { frequency: 'once' })
    const firestore = db('alice')
    const goal = doc(firestore, 'users/alice/goals/g1')
    const record = progressDoc(firestore, 'g1', '2026-10-28')
    const batch = writeBatch(firestore)
    batch.set(record, progress('2026-10-28'))
    batch.update(goal, { status: 'completed', updatedAt: serverTimestamp() })
    await assertSucceeds(batch.commit())
    // Finished, so it can't be ticked for another day.
    await assertFails(setDoc(progressDoc(firestore, 'g1', '2026-10-29'), progress('2026-10-29')))
    await assertSucceeds(deleteDoc(record))
    await assertSucceeds(updateDoc(goal, { status: 'active', updatedAt: serverTimestamp() }))
  })

  test('document ID must be a date that matches the date field', async () => {
    await seedGoal('g1')
    await assertFails(setDoc(progressDoc(db('alice'), 'g1', 'yesterday'), progress('yesterday')))
    await assertFails(setDoc(progressDoc(db('alice'), 'g1', '2026-10-28'), progress('2026-10-27')))
  })

  test('cannot add extra fields', async () => {
    await seedGoal('g1')
    await assertFails(
      setDoc(progressDoc(db('alice'), 'g1', '2026-10-28'), { ...progress('2026-10-28'), note: 'x' }),
    )
  })

  test('cannot log progress for a goal that does not exist', async () => {
    await assertFails(setDoc(progressDoc(db('alice'), 'missing', '2026-10-28'), progress('2026-10-28')))
  })

  test('cannot log progress for a completed goal', async () => {
    await seedGoal('g1', { status: 'completed' })
    await assertFails(setDoc(progressDoc(db('alice'), 'g1', '2026-10-28'), progress('2026-10-28')))
  })

  test('cannot log progress outside the goal dates', async () => {
    await seedGoal('g1', { startDate: '2026-10-10', endDate: '2026-10-20' })
    await assertFails(setDoc(progressDoc(db('alice'), 'g1', '2026-10-09'), progress('2026-10-09')))
    await assertFails(setDoc(progressDoc(db('alice'), 'g1', '2026-10-21'), progress('2026-10-21')))
    await assertSucceeds(setDoc(progressDoc(db('alice'), 'g1', '2026-10-20'), progress('2026-10-20')))
  })

  test('another user cannot read or write progress', async () => {
    await seedGoal('g1')
    await assertFails(getDocs(collection(db('bob'), 'users/alice/goals/g1/progress')))
    await assertFails(setDoc(progressDoc(db('bob'), 'g1', '2026-10-28'), progress('2026-10-28')))
  })
})

describe('groups', () => {
  const CODE = 'K7MP2Q'

  // A group owned by alice, with one shared goal. Rules are off while seeding.
  async function seedGroup() {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const firestore = context.firestore()
      await setDoc(doc(firestore, 'groups/grp'), {
        name: 'Runners',
        code: CODE,
        ownerId: 'alice',
        ownerName: 'Alice',
        createdAt: serverTimestamp(),
      })
      await setDoc(doc(firestore, `groupCodes/${CODE}`), { groupId: 'grp' })
      await setDoc(doc(firestore, 'groups/grp/members/alice'), {
        name: 'Alice',
        role: 'owner',
        code: CODE,
        joinedAt: serverTimestamp(),
      })
      await setDoc(doc(firestore, 'groups/grp/goals/run'), {
        title: 'Run 30 minutes',
        description: '',
        frequency: 'daily',
        createdAt: serverTimestamp(),
      })
    })
  }

  function member(code = CODE, role = 'member') {
    return { name: 'Bob', role, code, joinedAt: serverTimestamp() }
  }

  async function bobJoins() {
    await setDoc(doc(db('bob'), 'groups/grp/members/bob'), member())
  }

  function checkin(uid, date = '2026-10-28', note = '') {
    return { goalId: 'run', uid, name: uid, date, note, completedAt: serverTimestamp() }
  }

  test('members nudge each other once a day, as themselves only', async () => {
    await seedGroup()
    await bobJoins()
    const cheer = { from: 'bob', fromName: 'Bob', to: 'alice', kind: 'nudge', line: 0, date: '2026-10-28' }
    const at = (uid, id) => doc(db(uid), `groups/grp/cheers/${id}`)
    const id = '2026-10-28_bob_alice_nudge'

    await assertFails(setDoc(at('bob', id), { ...cheer, fromName: 'Alice' }))
    await assertSucceeds(setDoc(at('bob', id), cheer))
    await assertFails(setDoc(at('bob', id), { ...cheer, line: 1 }))
    await assertFails(setDoc(at('alice', '2026-10-29_bob_alice_nudge'), { ...cheer, date: '2026-10-29' }))
    await assertFails(setDoc(at('bob', '2026-10-28_bob_carol_nudge'), { ...cheer, to: 'carol' }))
    await assertSucceeds(getDocs(query(collection(db('alice'), 'groups/grp/cheers'), where('date', '==', '2026-10-28'))))
    await assertSucceeds(getDocs(query(collection(db('bob'), 'groups/grp/cheers'), where('from', '==', 'bob'))))
    await assertFails(getDoc(at('carol', id)))
    await assertSucceeds(deleteDoc(at('alice', id)))
  })

  test('owner creates a group, its code and their membership in one batch', async () => {
    const firestore = db('alice')
    const batch = writeBatch(firestore)
    batch.set(doc(firestore, 'groups/new'), {
      name: 'Readers',
      code: 'ABCD23',
      ownerId: 'alice',
      ownerName: 'Alice',
      startDate: '2026-10-01',
      endDate: null,
      createdAt: serverTimestamp(),
    })
    batch.set(doc(firestore, 'groupCodes/ABCD23'), { groupId: 'new' })
    batch.set(doc(firestore, 'groups/new/members/alice'), member('ABCD23', 'owner'))
    batch.set(doc(firestore, 'users/alice/groupMemberships/new'), { joinedAt: serverTimestamp() })
    await assertSucceeds(batch.commit())
  })

  test('cannot create a group for someone else, with a bad code or bad dates', async () => {
    const group = {
      name: 'X',
      code: 'ABCD23',
      ownerId: 'bob',
      ownerName: 'Bob',
      startDate: '2026-10-01',
      endDate: null,
      createdAt: serverTimestamp(),
    }
    const mine = { ...group, ownerId: 'alice' }
    await assertFails(setDoc(doc(db('alice'), 'groups/g2'), group))
    await assertFails(setDoc(doc(db('alice'), 'groups/g3'), { ...mine, code: 'abc' }))
    const { startDate: _omitted, ...withoutStart } = mine
    await assertFails(setDoc(doc(db('alice'), 'groups/g4'), withoutStart))
    await assertFails(setDoc(doc(db('alice'), 'groups/g5'), { ...mine, endDate: '2026-09-30' }))
  })

  test('only the owner changes the group dates, and nothing else', async () => {
    await seedGroup()
    await bobJoins()
    // The seeded group has no dates; the owner adds them.
    const dates = { startDate: '2026-10-05', endDate: '2026-12-31' }
    await assertFails(updateDoc(doc(db('bob'), 'groups/grp'), dates))
    await assertSucceeds(updateDoc(doc(db('alice'), 'groups/grp'), dates))
    await assertSucceeds(updateDoc(doc(db('alice'), 'groups/grp'), { endDate: null }))
    await assertFails(updateDoc(doc(db('alice'), 'groups/grp'), { endDate: '2026-10-01' }))
    await assertFails(updateDoc(doc(db('alice'), 'groups/grp'), { name: 'Renamed' }))
    await assertFails(updateDoc(doc(db('alice'), 'groups/grp'), { code: 'ZZZZ22' }))
  })

  test('a code that is already taken cannot be overwritten', async () => {
    await seedGroup()
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'groups/bobs'), {
        name: 'Bob group',
        code: CODE,
        ownerId: 'bob',
        ownerName: 'Bob',
        createdAt: serverTimestamp(),
      })
    })
    await assertFails(setDoc(doc(db('bob'), `groupCodes/${CODE}`), { groupId: 'bobs' }))
  })

  test('signed-in users can read one code but not list codes', async () => {
    await seedGroup()
    await assertSucceeds(getDoc(doc(db('bob'), `groupCodes/${CODE}`)))
    await assertFails(getDocs(collection(db('bob'), 'groupCodes')))
    await assertFails(getDoc(doc(signedOutDb(), `groupCodes/${CODE}`)))
  })

  test('non-members cannot read the group or its data', async () => {
    await seedGroup()
    await assertFails(getDoc(doc(db('bob'), 'groups/grp')))
    await assertFails(getDocs(collection(db('bob'), 'groups/grp/members')))
    await assertFails(getDocs(collection(db('bob'), 'groups/grp/goals')))
    await assertFails(getDocs(collection(db('bob'), 'groups/grp/checkins')))
  })

  test('joining needs the right code, and only as yourself', async () => {
    await seedGroup()
    await assertFails(setDoc(doc(db('bob'), 'groups/grp/members/bob'), member('WRONG2')))
    await assertFails(setDoc(doc(db('bob'), 'groups/grp/members/bob'), member(CODE, 'owner')))
    await assertFails(setDoc(doc(db('bob'), 'groups/grp/members/carol'), member()))
    await assertSucceeds(setDoc(doc(db('bob'), 'groups/grp/members/bob'), member()))
    await assertSucceeds(getDoc(doc(db('bob'), 'groups/grp')))
  })

  function groupGoal(overrides = {}) {
    return {
      title: 'Read',
      description: '',
      frequency: 'weekly',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      ...overrides,
    }
  }

  test('only the owner adds and deletes group goals', async () => {
    await seedGroup()
    await bobJoins()
    const goal = groupGoal()
    await assertFails(addDoc(collection(db('bob'), 'groups/grp/goals'), goal))
    await assertFails(deleteDoc(doc(db('bob'), 'groups/grp/goals/run')))
    await assertSucceeds(addDoc(collection(db('alice'), 'groups/grp/goals'), goal))
    await assertFails(addDoc(collection(db('alice'), 'groups/grp/goals'), { ...goal, frequency: 'hourly' }))
    await assertFails(addDoc(collection(db('alice'), 'groups/grp/goals'), { ...goal, frequency: 'once' }))
    // Dates belong to the group, not the goal.
    await assertFails(addDoc(collection(db('alice'), 'groups/grp/goals'), groupGoal({ startDate: '2026-10-01' })))
    await assertFails(addDoc(collection(db('alice'), 'groups/grp/goals'), groupGoal({ updatedAt: '2026-10-01' })))
  })

  test('only the owner edits a group goal, and createdAt stays the same', async () => {
    await seedGroup()
    await bobJoins()
    const edit = { title: 'Run 45 minutes', frequency: 'weekly', updatedAt: serverTimestamp() }
    await assertFails(updateDoc(doc(db('bob'), 'groups/grp/goals/run'), edit))
    await assertSucceeds(updateDoc(doc(db('alice'), 'groups/grp/goals/run'), edit))
    await assertFails(
      updateDoc(doc(db('alice'), 'groups/grp/goals/run'), { createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
    )
    await assertFails(
      updateDoc(doc(db('alice'), 'groups/grp/goals/run'), { startDate: '2026-10-01', updatedAt: serverTimestamp() }),
    )
  })

  test('check-ins must fall within the group dates', async () => {
    await seedGroup()
    await bobJoins()
    await updateDoc(doc(db('alice'), 'groups/grp'), { startDate: '2026-10-10', endDate: '2026-10-20' })
    const bobDb = db('bob')
    await assertFails(setDoc(doc(bobDb, 'groups/grp/checkins/run_2026-10-09_bob'), checkin('bob', '2026-10-09')))
    await assertFails(setDoc(doc(bobDb, 'groups/grp/checkins/run_2026-10-21_bob'), checkin('bob', '2026-10-21')))
    await assertSucceeds(setDoc(doc(bobDb, 'groups/grp/checkins/run_2026-10-10_bob'), checkin('bob', '2026-10-10')))
    await assertSucceeds(setDoc(doc(bobDb, 'groups/grp/checkins/run_2026-10-20_bob'), checkin('bob', '2026-10-20')))
  })

  test('members check in as themselves, once per goal and date', async () => {
    await seedGroup()
    await bobJoins()
    const bobDb = db('bob')
    const mine = doc(bobDb, 'groups/grp/checkins/run_2026-10-28_bob')
    await assertSucceeds(setDoc(mine, checkin('bob', '2026-10-28', '5k done')))
    await assertFails(setDoc(mine, checkin('bob', '2026-10-28')))
    await assertFails(setDoc(doc(bobDb, 'groups/grp/checkins/run_2026-10-28_alice'), checkin('alice')))
    await assertFails(setDoc(doc(bobDb, 'groups/grp/checkins/x_2026-10-28_bob'), checkin('bob')))
    await assertFails(
      setDoc(doc(bobDb, 'groups/grp/checkins/run_2026-10-29_bob'), checkin('bob', '2026-10-29', 'x'.repeat(141))),
    )
    // Everyone in the group can see it.
    await assertSucceeds(getDocs(query(collection(db('alice'), 'groups/grp/checkins'), where('date', '>=', '2026-10-26'))))
  })

  test('the member or the owner edits the note, and only the note', async () => {
    await seedGroup()
    await bobJoins()
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'groups/grp/members/carol'), member())
    })
    await setDoc(doc(db('bob'), 'groups/grp/checkins/run_2026-10-28_bob'), checkin('bob'))
    await assertSucceeds(updateDoc(doc(db('bob'), 'groups/grp/checkins/run_2026-10-28_bob'), { note: 'Felt great' }))
    await assertFails(updateDoc(doc(db('bob'), 'groups/grp/checkins/run_2026-10-28_bob'), { date: '2026-10-01' }))
    await assertSucceeds(updateDoc(doc(db('alice'), 'groups/grp/checkins/run_2026-10-28_bob'), { note: 'Edited' }))
    // Another member can't.
    await assertFails(updateDoc(doc(db('carol'), 'groups/grp/checkins/run_2026-10-28_bob'), { note: 'Nope' }))
  })

  test('the owner can fill in check-ins for members, but nobody else can', async () => {
    await seedGroup()
    await bobJoins()
    const aliceDb = db('alice')
    // Alice (owner) fills in a past day for Bob.
    await assertSucceeds(setDoc(doc(aliceDb, 'groups/grp/checkins/run_2026-10-21_bob'), checkin('bob', '2026-10-21')))
    // Not for someone who isn't in the group.
    await assertFails(setDoc(doc(aliceDb, 'groups/grp/checkins/run_2026-10-21_carol'), checkin('carol', '2026-10-21')))
    // Bob (member) can't fill in for Alice.
    await assertFails(setDoc(doc(db('bob'), 'groups/grp/checkins/run_2026-10-21_alice'), checkin('alice', '2026-10-21')))
    // The owner can undo it again.
    await assertSucceeds(deleteDoc(doc(aliceDb, 'groups/grp/checkins/run_2026-10-21_bob')))
  })

  test('members can leave; the owner can delete the group', async () => {
    await seedGroup()
    await bobJoins()
    await setDoc(doc(db('bob'), 'groups/grp/checkins/run_2026-10-28_bob'), checkin('bob'))

    // Bob can't remove Alice or delete the group.
    await assertFails(deleteDoc(doc(db('bob'), 'groups/grp/members/alice')))
    await assertFails(deleteDoc(doc(db('bob'), 'groups/grp')))
    await assertFails(deleteDoc(doc(db('bob'), `groupCodes/${CODE}`)))

    await setDoc(doc(db('alice'), 'groups/grp/stakes/settings'), {
      reward: 'Eat out',
      punishment: '',
      need: 80,
      since: '2026-10-28',
      updatedAt: serverTimestamp(),
    })
    const bobClaim = { uid: 'bob', kind: 'reward', date: '2026-10-28', label: 'Eat out', doneAt: serverTimestamp() }
    await setDoc(doc(db('bob'), 'groups/grp/stakeClaims/bob_reward_2026-10-28'), bobClaim)
    await assertFails(deleteDoc(doc(db('bob'), 'groups/grp/stakes/settings')))

    // Bob leaves: his check-ins and claims, then his membership.
    await assertSucceeds(
      getDocs(query(collection(db('bob'), 'groups/grp/stakeClaims'), where('uid', '==', 'bob'))),
    )
    await assertSucceeds(deleteDoc(doc(db('bob'), 'groups/grp/stakeClaims/bob_reward_2026-10-28')))
    await assertSucceeds(deleteDoc(doc(db('bob'), 'groups/grp/checkins/run_2026-10-28_bob')))
    await assertSucceeds(deleteDoc(doc(db('bob'), 'groups/grp/members/bob')))
    await assertFails(getDoc(doc(db('bob'), 'groups/grp')))

    // Alice deletes the group: the code, her membership and the group in one batch.
    const aliceDb = db('alice')
    await assertSucceeds(getDocs(collection(aliceDb, 'groups/grp/stakeClaims')))
    await assertSucceeds(deleteDoc(doc(aliceDb, 'groups/grp/stakes/settings')))
    await assertSucceeds(deleteDoc(doc(aliceDb, 'groups/grp/goals/run')))
    const batch = writeBatch(aliceDb)
    batch.delete(doc(aliceDb, `groupCodes/${CODE}`))
    batch.delete(doc(aliceDb, 'groups/grp/members/alice'))
    batch.delete(doc(aliceDb, 'groups/grp'))
    await assertSucceeds(batch.commit())
  })

  function stakes(overrides = {}) {
    return {
      reward: 'Hot chocolate',
      punishment: 'Skip tea for 7 days',
      need: 80,
      since: '2026-10-28',
      updatedAt: serverTimestamp(),
      ...overrides,
    }
  }

  test('only the owner sets the group reward and punishment; members read them', async () => {
    await seedGroup()
    await bobJoins()
    await assertFails(setDoc(doc(db('bob'), 'groups/grp/stakes/settings'), stakes()))
    await assertFails(setDoc(doc(db('alice'), 'groups/grp/stakes/other'), stakes()))
    await assertFails(setDoc(doc(db('alice'), 'groups/grp/stakes/settings'), stakes({ reward: 'x'.repeat(61) })))
    await assertFails(setDoc(doc(db('alice'), 'groups/grp/stakes/settings'), stakes({ reward: '', punishment: '' })))
    await assertFails(setDoc(doc(db('alice'), 'groups/grp/stakes/settings'), stakes({ need: 0 })))
    await assertFails(setDoc(doc(db('alice'), 'groups/grp/stakes/settings'), stakes({ need: 101 })))
    await assertSucceeds(setDoc(doc(db('alice'), 'groups/grp/stakes/settings'), stakes()))
    await assertSucceeds(setDoc(doc(db('alice'), 'groups/grp/stakes/settings'), stakes({ earlier: { '2026-11-02': 90 } })))
    await assertFails(setDoc(doc(db('alice'), 'groups/grp/stakes/settings'), stakes({ earlier: 'ninety' })))
    await assertSucceeds(getDoc(doc(db('bob'), 'groups/grp/stakes/settings')))
    await assertFails(getDoc(doc(db('carol'), 'groups/grp/stakes/settings')))
  })

  test('members mark their own claims; the owner can mark anyone\'s', async () => {
    await seedGroup()
    await bobJoins()
    const claim = (uid) => ({ uid, kind: 'reward', date: '2026-10-28', label: 'Hot chocolate', doneAt: serverTimestamp() })
    await assertSucceeds(setDoc(doc(db('bob'), 'groups/grp/stakeClaims/bob_reward_2026-10-28'), claim('bob')))
    await assertFails(setDoc(doc(db('bob'), 'groups/grp/stakeClaims/alice_reward_2026-10-28'), claim('alice')))
    await assertFails(setDoc(doc(db('bob'), 'groups/grp/stakeClaims/wrong-id'), claim('bob')))
    await assertSucceeds(setDoc(doc(db('alice'), 'groups/grp/stakeClaims/bob_punishment_2026-10-28'), {
      ...claim('bob'),
      kind: 'punishment',
    }))
    await assertSucceeds(deleteDoc(doc(db('bob'), 'groups/grp/stakeClaims/bob_reward_2026-10-28')))
  })

  test('group memberships list is private to its owner', async () => {
    await assertSucceeds(setDoc(doc(db('bob'), 'users/bob/groupMemberships/grp'), { joinedAt: serverTimestamp() }))
    await assertFails(getDocs(collection(db('alice'), 'users/bob/groupMemberships')))
    await assertFails(setDoc(doc(db('alice'), 'users/bob/groupMemberships/x'), { joinedAt: serverTimestamp() }))
  })
})

describe('personal rewards and punishments', () => {
  const settings = {
    reward: 'Spa day',
    punishment: '',
    rewardEvery: 10,
    since: '2026-10-28',
    updatedAt: serverTimestamp(),
  }

  test('only you set and read your own', async () => {
    await assertSucceeds(setDoc(doc(db('alice'), 'users/alice/stakes/settings'), settings))
    await assertSucceeds(getDoc(doc(db('alice'), 'users/alice/stakes/settings')))
    await assertFails(getDoc(doc(db('bob'), 'users/alice/stakes/settings')))
    await assertFails(setDoc(doc(db('bob'), 'users/alice/stakes/settings'), settings))
    await assertFails(setDoc(doc(db('alice'), 'users/alice/stakes/settings'), { ...settings, extra: true }))
  })

  test('claims use {kind}_{date} as their id', async () => {
    const claim = { kind: 'reward', date: '2026-11-04', label: 'Spa day', doneAt: serverTimestamp() }
    await assertSucceeds(setDoc(doc(db('alice'), 'users/alice/stakeClaims/reward_2026-11-04'), claim))
    await assertFails(setDoc(doc(db('alice'), 'users/alice/stakeClaims/reward_2026-11-05'), claim))
    await assertFails(setDoc(doc(db('alice'), 'users/alice/stakeClaims/bonus_2026-11-04'), { ...claim, kind: 'bonus' }))
    await assertFails(getDoc(doc(db('bob'), 'users/alice/stakeClaims/reward_2026-11-04')))
    await assertSucceeds(deleteDoc(doc(db('alice'), 'users/alice/stakeClaims/reward_2026-11-04')))
  })
})

describe('reward list, check-ins, reviews and focus sessions', () => {
  const reward = (extra = {}) => ({
    name: 'Hot chocolate', cost: 180, days: 10, startedOn: '2026-10-01', claims: 0, createdAt: serverTimestamp(), ...extra,
  })
  const checkin = (extra = {}) => ({ date: '2026-10-05', note: '', done: 2, missed: 1, updatedAt: serverTimestamp(), ...extra })
  const review = (extra = {}) => ({
    weekStart: '2026-10-05', priorities: ['a', '', ''], goodDays: 5, missedDays: 1, focusMinutes: 100,
    updatedAt: serverTimestamp(), ...extra,
  })
  const session = (extra = {}) => ({
    date: '2026-10-05', label: 'Study', goalId: null, minutes: 25, createdAt: serverTimestamp(), ...extra,
  })

  test('only you can use yours', async () => {
    await assertSucceeds(setDoc(doc(db('alice'), 'users/alice/rewardItems/r1'), reward()))
    await assertSucceeds(setDoc(doc(db('alice'), 'users/alice/dailyCheckins/2026-10-05'), checkin()))
    await assertSucceeds(setDoc(doc(db('alice'), 'users/alice/weeklyReviews/2026-10-05'), review()))
    await assertSucceeds(setDoc(doc(db('alice'), 'users/alice/sessions/s1'), session()))
    for (const path of ['rewardItems/r1', 'dailyCheckins/2026-10-05', 'weeklyReviews/2026-10-05', 'sessions/s1']) {
      await assertFails(getDoc(doc(db('bob'), `users/alice/${path}`)))
      await assertFails(deleteDoc(doc(db('bob'), `users/alice/${path}`)))
    }
    await assertFails(setDoc(doc(db('bob'), 'users/alice/sessions/s2'), session()))
  })

  test('bad values are refused', async () => {
    const rewards = doc(db('alice'), 'users/alice/rewardItems/r1')
    await assertFails(setDoc(rewards, reward({ cost: 0 })))
    await assertFails(setDoc(rewards, reward({ days: 0 })))
    await assertFails(setDoc(rewards, reward({ claims: 3 })))
    await assertFails(setDoc(rewards, reward({ extra: true })))
    await assertFails(setDoc(doc(db('alice'), 'users/alice/dailyCheckins/2026-10-06'), checkin()))
    await assertFails(setDoc(doc(db('alice'), 'users/alice/weeklyReviews/2026-10-05'), review({ priorities: ['a'] })))
    await assertFails(setDoc(doc(db('alice'), 'users/alice/sessions/s1'), session({ minutes: 181 })))
  })

  test('a reward only changes by being claimed', async () => {
    const item = doc(db('alice'), 'users/alice/rewardItems/r1')
    await setDoc(item, reward())
    await assertFails(updateDoc(item, { days: 1 }))
    await assertFails(updateDoc(item, { cost: 1, claims: 1 }))
    await assertSucceeds(updateDoc(item, { days: 9, startedOn: '2026-10-12', claims: 1 }))
  })

  test('a check-in may carry what was learnt from misses', async () => {
    const item = doc(db('alice'), 'users/alice/dailyCheckins/2026-10-05')
    await assertSucceeds(setDoc(item, checkin({ lessons: [{ title: 'Study', reason: 'Too tired', next: 'Start earlier' }] })))
    await assertFails(setDoc(item, checkin({ lessons: 'none' })))
  })

  test('counter goals are yours, with known fields', async () => {
    const counter = (extra = {}) => ({
      name: 'Water', mark: '💧', unit: 'ml', step: 250, target: 3000, period: 'day', since: '2026-10-05',
      days: { '2026-10-05': 250 },
      ...extra,
    })
    const item = doc(db('alice'), 'users/alice/counters/water')
    await assertSucceeds(setDoc(item, counter()))
    // One more day is merged into the rest, as the app does it.
    await assertSucceeds(setDoc(item, counter({ days: { '2026-10-06': 500 } }), { merge: true }))
    await assertFails(setDoc(item, counter({ days: 250 })))
    await assertFails(setDoc(item, counter({ since: 'yesterday' })))
    await assertFails(setDoc(item, counter({ period: 'year' })))
    await assertFails(setDoc(item, counter({ extra: true })))
    await assertFails(getDoc(doc(db('bob'), 'users/alice/counters/water')))
    await assertFails(setDoc(doc(db('bob'), 'users/alice/counters/water'), counter()))
  })

  test('only you record which tutorial you have seen', async () => {
    const item = doc(db('alice'), 'users/alice/settings/tutorial')
    await assertSucceeds(setDoc(item, { seen: 1 }))
    await assertSucceeds(setDoc(item, { seen: 2 }))
    await assertFails(setDoc(item, { seen: -1 }))
    await assertFails(setDoc(item, { seen: 1, extra: true }))
    await assertFails(setDoc(doc(db('alice'), 'users/alice/settings/other'), { seen: 1 }))
    await assertFails(getDoc(doc(db('bob'), 'users/alice/settings/tutorial')))
  })

  test('planner, plans, vision and periods are private and checked', async () => {
    const mine = (path) => doc(db('alice'), `users/alice/${path}`)
    await assertSucceeds(setDoc(mine('tasks/t1'), { title: 'Call', date: '2026-10-05', top: false, done: false }))
    await assertSucceeds(setDoc(mine('plans/p1'), { title: 'Job', month: '', weekly: ['a'], done: {}, goalIds: [], createdAt: serverTimestamp() }))
    await assertSucceeds(updateDoc(mine('plans/p1'), { done: { '2026-10-05': [0] } }))
    await assertFails(updateDoc(mine('plans/p1'), { title: 'Other' }))
    await assertSucceeds(updateDoc(mine('plans/p1'), { endDate: '2027-02-28', rewards: ['Coffee', '', '', 'Trip'] }))
    await assertSucceeds(updateDoc(mine('plans/p1'), { claimed: [25] }))
    await assertFails(updateDoc(mine('plans/p1'), { claimed: [30] }))
    await assertFails(updateDoc(mine('plans/p1'), { endDate: 'soon' }))
    await assertFails(updateDoc(mine('plans/p1'), { rewards: ['', '', '', 'x'.repeat(61)] }))
    await assertFails(updateDoc(mine('plans/p1'), { rewards: ['a', 'b', 'c', 'd', 'e'] }))
    // Its steps and month can change later; the other fields can't.
    const ids = (count) => Array.from({ length: count }, (_, i) => `g${i}`)
    const plan = { title: 'Run', month: '', weekly: [], done: {}, goalIds: ids(13), createdAt: serverTimestamp() }
    await assertSucceeds(setDoc(mine('plans/p2'), plan))
    await assertSucceeds(updateDoc(mine('plans/p2'), { month: 'Run 2 km', goalIds: ids(100) }))
    await assertFails(updateDoc(mine('plans/p2'), { goalIds: ids(101) }))
    await assertFails(updateDoc(mine('plans/p2'), { goalIds: 'g1' }))
    await assertFails(updateDoc(mine('plans/p2'), { month: 'x'.repeat(101) }))
    await assertFails(updateDoc(mine('plans/p2'), { weekly: ['a'] }))
    await assertFails(updateDoc(mine('plans/p2'), { createdAt: serverTimestamp() }))
    await assertFails(updateDoc(doc(db('bob'), 'users/alice/plans/p2'), { goalIds: [] }))
    await assertFails(setDoc(mine('plans/p3'), { ...plan, goalIds: ids(101) }))
    await assertSucceeds(setDoc(mine('vision/v1'), { title: 'Flat', theme: 1, createdAt: serverTimestamp() }))
    await assertSucceeds(updateDoc(mine('vision/v1'), { planId: 'p1' }))
    await assertFails(updateDoc(mine('vision/v1'), { title: 'Other' }))
    await assertSucceeds(setDoc(mine('vision/v2'), { title: 'Job', theme: 0, planId: 'p1', createdAt: serverTimestamp() }))
    await assertFails(updateDoc(doc(db('bob'), 'users/alice/vision/v1'), { planId: 'x' }))
    await assertSucceeds(setDoc(mine('periods/2026-10-05'), { start: '2026-10-05', end: '2026-10-09' }))
    await assertFails(setDoc(mine('periods/2026-10-06'), { start: '2026-10-06', end: '2026-10-01' }))
    await assertSucceeds(setDoc(mine('settings/profile'), { sex: 'female' }))
    await assertFails(setDoc(mine('settings/profile'), { sex: 'x' }))
    for (const path of ['tasks/t1', 'plans/p1', 'vision/v1', 'periods/2026-10-05', 'settings/profile']) {
      await assertFails(getDoc(doc(db('bob'), `users/alice/${path}`)))
    }
  })

  test('a focus session cannot be edited', async () => {
    const item = doc(db('alice'), 'users/alice/sessions/s1')
    await setDoc(item, session())
    await assertFails(updateDoc(item, { minutes: 50 }))
  })
})
