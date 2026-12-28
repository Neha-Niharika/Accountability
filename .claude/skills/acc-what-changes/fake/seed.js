// Made-up data: one week, Sunday 20 to Saturday 26 December 2026.
//
// `__VERSION__` is 'now', 'new' or 'demo'. Use it only while a change stores something
// the app can't read yet. The demo in the README needs "Run a 5K" at 22 percent, so
// that ticking today's run reaches its first reward.
import { put, Timestamp } from './firestore.js'

const DEMO = 'users/demo'
const DAYS = ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26']
const at = (date, time = '09:00') => new Timestamp(new Date(`${date}T${time}:00`).getTime())
const on = (...numbers) => numbers.map((day) => `2026-12-${day}`)

/* ---------- Daily and weekly goals ---------- */

const RUN = 'Run a 5K: 20 minutes running or walking'
const SPANISH = 'Learn Spanish: 15 minutes practice'
const SLEEP = 'Lights out by 11 pm'
const TIDY = 'Tidy the desk for 5 minutes'

const goals = [
  ['run', RUN, 'Fitness', { core: true, minute: '08:01', done: on(20, 22, 23, 24, 25) }],
  ['spanish', SPANISH, 'Learning', { core: true, minute: '08:02', done: on(20, 21, 22, 23, 24, 25, 26) }],
  ['sleep', SLEEP, 'Health', { core: true, minute: '08:03', done: on(20, 21, 22, 23, 24, 25) }],
  ['runs', 'Run a 5K: run outdoors', 'Fitness', { weekly: 3, minute: '07:53', done: on(22, 24, 25) }],
  ['walk', 'Run a 5K: one long walk on Sunday', 'Fitness', { weekly: 1, minute: '07:52', done: on(20) }],
  ['stretch', 'Run a 5K: stretch after each run', 'Fitness', { weekly: 1, minute: '07:51', done: on(25) }],
  ['shoes', 'Run a 5K: buy running shoes', 'Fitness', { once: true, minute: '07:50', done: [] }],
  ['app', 'Learn Spanish: pick a course', 'Learning', { once: true, minute: '07:50', done: on(22), status: 'completed', changed: '2026-12-22' }],
  ['talk', 'Learn Spanish: 1 conversation with a person', 'Learning', { weekly: 1, minute: '07:55', done: [] }],
  ['words', 'Learn Spanish: revise the week’s words', 'Learning', { weekly: 1, minute: '07:54', done: on(24) }],
  ['tidy', TIDY, 'Personal', { minute: '08:04', done: on(20, 21, 23, 25, 26), description: 'Only what I can see from the chair.' }],
  ['cook', 'Cook dinner at home', 'Health', { weekly: 3, minute: '08:05', done: on(22, 24) }],
  ['call', 'Call a friend', 'Personal', { weekly: 1, minute: '08:06', done: on(23) }],
  ['budget', 'Set up a budget sheet', 'Finance', { weekly: 2, minute: '08:07', done: on(21, 24), end: '2026-12-27', status: 'completed' }],
]

for (const [id, title, category, { core, weekly, once: single, minute, done, end, status, description, changed }] of goals) {
  put(`${DEMO}/goals/${id}`, {
    title,
    description: description ?? '',
    category,
    frequency: single ? 'once' : weekly ? 'weekly' : 'daily',
    timesPerWeek: weekly ?? 1,
    startDate: DAYS[0],
    endDate: end ?? null,
    status: status ?? 'active',
    coreSince: core ? DAYS[0] : null,
    coreUntil: null,
    createdAt: at(DAYS[0], minute),
    updatedAt: at(changed ?? DAYS[0], minute),
  })
  for (const date of done) put(`${DEMO}/goals/${id}/progress/${date}`, { date, completedAt: at(date, '20:15') })
}

/* ---------- Big goals and the vision board ---------- */

put(`${DEMO}/plans/run5k`, {
  title: 'Run a 5K',
  month: 'Run 2 km without stopping',
  weekly: [],
  goalIds: ['shoes', 'stretch', 'walk', 'runs', 'run'],
  done: {},
  endDate: '2027-01-10',
  rewards: ['New running socks', 'A massage', 'Movie day', 'New running shoes'],
  claimed: [],
  createdAt: at(DAYS[0], '08:01'),
})
put(`${DEMO}/plans/learnspanish`, {
  title: 'Learn Spanish',
  month: 'Learn the basics',
  weekly: [],
  goalIds: ['app', 'words', 'talk', 'spanish'],
  done: {},
  endDate: '2027-02-28',
  rewards: ['Churros and hot chocolate', 'A Spanish film', 'Tapas with friends', 'A weekend trip'],
  claimed: [],
  createdAt: at(DAYS[0], '08:02'),
})
put(`${DEMO}/vision/v1`, { title: 'Run a 5K', theme: 1, planId: 'run5k', createdAt: at(DAYS[0], '08:01') })
put(`${DEMO}/vision/v2`, { title: 'Learn Spanish', theme: 3, planId: 'learnspanish', createdAt: at(DAYS[0], '08:02') })
put(`${DEMO}/vision/v3`, { title: 'Trip to the beach', theme: 2, createdAt: at(DAYS[1], '08:03') })

/* ---------- Goals you count ---------- */

const amounts = (list) => Object.fromEntries(DAYS.map((date, index) => [date, list[index]]))
const WATER = 'Drink at least 3 L of water'
put(`${DEMO}/counters/water`, {
  name: WATER, mark: '💧', unit: 'ml', step: 250, target: 3000, period: 'day', since: DAYS[0],
  days: amounts([2500, 3000, 2250, 3250, 3000, 2750, 1750]),
})
put(`${DEMO}/counters/pages`, {
  name: 'Pages read', mark: '📖', unit: 'pages', step: 5, target: 20, period: 'day', since: DAYS[0],
  days: amounts([20, 10, 25, 20, 0, 30, 10]),
})

/* ---------- Evening check-ins, 20 to 25 December ---------- */

// day, note, what was missed and why, what to do differently the next day
const checkins = [
  [20, 'Good start. Mornings suit me.', [[WATER, 'Forgot']], 'Keep a bottle on my desk'],
  [21, 'Long day at work.', [[RUN, 'Too tired'], ['Pages read', 'Not enough time']], 'Run before work, not after'],
  [22, '', [[TIDY, 'Got distracted'], [WATER, 'Forgot']], 'Fill the bottle when I sit down to work'],
  [23, 'Best day so far. All of it done by 8 pm.', []],
  [24, 'Guests over, but the run still happened.', [[TIDY, 'Not enough time'], ['Pages read', 'Not enough time']], 'Do the small ones before guests arrive'],
  [25, 'Lunch with family, and still did all three.', [[WATER, 'Forgot']], 'Drink a glass with each meal'],
]
for (const [day, note, lessons, next] of checkins) {
  const date = `2026-12-${day}`
  put(`${DEMO}/dailyCheckins/${date}`, {
    date,
    note,
    done: 6 - lessons.length,
    missed: lessons.length,
    lessons: lessons.map(([title, reason]) => ({ title, reason, next })),
    updatedAt: at(date, '20:30'),
  })
}
put(`${DEMO}/weeklyReviews/2026-12-14`, {
  weekStart: '2026-12-14',
  priorities: ['Run three times', 'Finish Spanish lesson 4', 'Cook at home three times'],
  goodDays: 1,
  missedDays: 0,
  focusMinutes: 25,
  updatedAt: at(DAYS[0], '20:45'),
})

/* ---------- Focus sessions ---------- */

const sessions = [
  [20, 'spanish', 25], [21, 'spanish', 25], [21, null, 25], [22, 'spanish', 25], [22, null, 50],
  [23, 'spanish', 25], [24, 'spanish', 25], [25, 'spanish', 15], [26, 'spanish', 25], [26, null, 20],
]
sessions.forEach(([day, goalId, minutes], index) => {
  const date = `2026-12-${day}`
  put(`${DEMO}/sessions/s${String(index).padStart(2, '0')}`, {
    date, goalId, minutes, label: goalId ? SPANISH : 'Focus', createdAt: at(date, '18:00'),
  })
})

/* ---------- Planner ---------- */

const tasks = [
  [20, 'Plan the week', true, true], [20, 'Order running socks', false, true],
  [21, 'Reply to Asha', true, true], [21, 'Return library books', false, false],
  [22, 'Grocery shopping', true, true], [22, 'Water the plants', false, true],
  [23, 'Book a dentist visit', true, true], [23, 'Print the tickets', false, true],
  [24, 'Wrap the gifts', true, true], [24, 'Bake a cake', false, true],
  [25, 'Lunch with family', true, true],
  [26, 'Finish Spanish lesson 4', true, true], [26, 'Pick a route for the long walk', true, false],
  [26, 'Clean the kitchen', false, false], [26, 'Charge the headphones', false, true],
  [27, 'Long walk in the park', true, false], [27, 'Sunday review', false, false],
  [28, 'Renew the gym pass', false, false], [30, 'Pay the phone bill', true, false], [31, 'New Year dinner', false, false],
]
tasks.forEach(([day, title, top, done], index) => {
  put(`${DEMO}/tasks/${String(index).padStart(3, '0')}`, { title, date: `2026-12-${day}`, top, done })
})

/* ---------- Rewards ---------- */

const rewards = [['Hot chocolate', 150, 9], ['Movie night', 450, 14], ['New running shoes', 3500, 38]]
rewards.forEach(([name, cost, days], index) => {
  put(`${DEMO}/rewardItems/r${index}`, { name, cost, days, startedOn: DAYS[0], claims: 0, createdAt: at(DAYS[0], `08:1${index}`) })
})

/* ---------- Profile and period log ---------- */

put(`${DEMO}/settings/profile`, { sex: 'female' })
put(`${DEMO}/settings/tutorial`, { seen: 99 })
for (const [start, end] of [['2026-09-10', '2026-09-14'], ['2026-10-08', '2026-10-12'], ['2026-11-06', '2026-11-10'], ['2026-12-04', '2026-12-08']]) {
  put(`${DEMO}/periods/${start}`, { start, end })
}

/* ---------- A group ---------- */

const GROUP = 'groups/studycrew'
const CODE = 'K7MP2Q'
const members = [['demo', 'Demo User', 'owner'], ['asha', 'Asha', 'member'], ['rohan', 'Rohan', 'member']]
put(GROUP, { name: 'Study crew', code: CODE, ownerId: 'demo', ownerName: 'Demo User', startDate: DAYS[0], endDate: null, createdAt: at(DAYS[0], '09:00') })
put(`groupCodes/${CODE}`, { groupId: 'studycrew' })
put(`${DEMO}/groupMemberships/studycrew`, { joinedAt: at(DAYS[0], '09:00') })
members.forEach(([id, name, role], index) => {
  put(`${GROUP}/members/${id}`, { name, role, code: CODE, joinedAt: at(DAYS[0], `09:0${index}`) })
})
put(`${GROUP}/goals/study`, { title: 'Study for one hour', description: 'Phones in another room.', frequency: 'daily', createdAt: at(DAYS[0], '09:05'), updatedAt: at(DAYS[0], '09:05') })
put(`${GROUP}/goals/share`, { title: 'Share one thing you learned', description: '', frequency: 'weekly', createdAt: at(DAYS[0], '09:06'), updatedAt: at(DAYS[0], '09:06') })

const NOTES = { demo_26: 'Finished chapter 3', asha_26: 'Two hours today', rohan_25: 'Half an hour before lunch, half after' }
const groupCheckins = [
  ['study', 'demo', [20, 21, 22, 23, 25, 26]], ['study', 'asha', [20, 21, 22, 23, 24, 25, 26]], ['study', 'rohan', [20, 22, 23, 24, 25]],
  ['share', 'asha', [22]], ['share', 'demo', [20]],
]
for (const [goalId, uid, days] of groupCheckins) {
  const name = members.find(([id]) => id === uid)[1]
  for (const day of days) {
    const date = `2026-12-${day}`
    put(`${GROUP}/checkins/${goalId}_${date}_${uid}`, { goalId, uid, name, date, note: NOTES[`${uid}_${day}`] ?? '', completedAt: at(date, '19:00') })
  }
}
put(`${GROUP}/stakes/settings`, { reward: 'Eat out', punishment: 'Skip Instagram for 7 days', need: 80, since: DAYS[0], updatedAt: at(DAYS[0], '09:10') })
put(`${GROUP}/cheers/2026-12-26_asha_demo_cheer`, { from: 'asha', fromName: 'Asha', to: 'demo', kind: 'cheer', line: 1, date: DAYS[6] })

/* ---------- Other accounts, see auth.js ---------- */

// "?new": no goals yet, and the first questions are answered.
put('users/newcomer/settings/profile', { sex: 'unsaid' })
put('users/newcomer/settings/tutorial', { seen: 99 })

// "?plain": daily and weekly goals, but no big goal and no picture.
put('users/plain/settings/profile', { sex: 'unsaid' })
put('users/plain/settings/tutorial', { seen: 99 })
const plain = [
  ['water', 'Water the plants', 'Personal', 2, on(22)], ['read', 'Read 10 pages', 'Learning', 0, on(24, 25)],
  ['walk', 'Walk for 20 minutes', 'Health', 0, on(23, 24, 25, 26)],
]
plain.forEach(([id, title, category, weekly, done], index) => {
  put(`users/plain/goals/${id}`, {
    title, description: '', category, frequency: weekly ? 'weekly' : 'daily', timesPerWeek: weekly || 1, startDate: DAYS[0], endDate: null,
    status: 'active', coreSince: weekly ? null : DAYS[0], coreUntil: null, createdAt: at(DAYS[0], `09:0${index}`), updatedAt: at(DAYS[0], `09:0${index}`),
  })
  for (const date of done) put(`users/plain/goals/${id}/progress/${date}`, { date, completedAt: at(date) })
})

// "?starter": the first visit, with one goal made and nothing answered yet.
put('users/starter/settings/tutorial', { seen: 99 })
put('users/starter/goals/walk', {
  title: 'Walk for 20 minutes', description: '', category: 'Health', frequency: 'daily', timesPerWeek: 1, startDate: DAYS[6], endDate: null,
  status: 'active', coreSince: null, coreUntil: null, createdAt: at(DAYS[6]), updatedAt: at(DAYS[6]),
})

// "?old": a big goal saved when weekly steps were still texts.
put('users/older/settings/profile', { sex: 'unsaid' })
put('users/older/settings/tutorial', { seen: 99 })
put('users/older/goals/piano', {
  title: 'Play the piano: 15 minutes practice', description: '', category: 'Learning', frequency: 'daily', timesPerWeek: 1,
  startDate: DAYS[0], endDate: null, status: 'active', coreSince: null, coreUntil: null, createdAt: at(DAYS[0]), updatedAt: at(DAYS[0]),
})
for (const date of on(20, 21, 22)) put(`users/older/goals/piano/progress/${date}`, { date, completedAt: at(date) })
put('users/older/plans/piano', {
  title: 'Play the piano', month: 'One easy song', weekly: ['Learn 4 bars', 'Play for a friend'], goalIds: ['piano', 'gone'],
  done: { '2026-12-14': [0], '2026-12-21': [1] }, endDate: '2027-01-03', rewards: ['Tea', '', '', ''], claimed: [], createdAt: at(DAYS[0]),
})
