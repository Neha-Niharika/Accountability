// Unit tests for the week/month statistics. No emulator needed: npm test
import { planProgress } from '../src/utils/goalRewards.js'
import { earlierNeeds, needFor, pastWeeks, weekResult } from '../src/utils/groupDeal.js'
import {
  estimatePeriod,
  joinBigGoals,
  periodError,
  pickedSteps,
  pointsFor,
  stepRows,
  stepsDone,
  stepsOf,
  suggestSteps,
  suggestTheme,
} from '../src/utils/planning.js'
import { isFinishedSince, isNeededToday } from '../src/utils/progress.js'
import { LATEST_VERSION, stepsAfter } from '../src/utils/tutorial.js'
import { amountText, isMetOn, isMissedOn, listCounters, periodTotal } from '../src/utils/counters.js'
import { isLessonComplete } from '../src/utils/lessons.js'
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { addDays, dateKeysBetween, endOfMonth, startOfWeek, toDateKey } from '../src/utils/dates.js'
import {
  dayCompletion,
  goalStreak,
  isGoalInRange,
  nextMilestone,
  periodStats,
  shadeLevel,
  sinceStartStats,
  stakeEvents,
  streakStats,
} from '../src/utils/stats.js'
import { isCoreOn, isInMinimum, minimumDates } from '../src/utils/minimum.js'
import { isDoneForPeriod } from '../src/utils/progress.js'
import { drawDays, nearestReward, rewardProgress } from '../src/utils/rewards.js'
import { formatClock, nextMode, secondsFor } from '../src/utils/timer.js'

function goal(overrides = {}) {
  return { id: 'g1', frequency: 'daily', startDate: '2026-10-01', endDate: null, status: 'active', ...overrides }
}

describe('dates', () => {
  test('weeks start on Monday', () => {
    assert.equal(toDateKey(startOfWeek(new Date(2026, 9, 28))), '2026-10-26') // Wednesday
    assert.equal(toDateKey(startOfWeek(new Date(2026, 10, 1))), '2026-10-26') // Sunday
    assert.equal(toDateKey(startOfWeek(new Date(2026, 9, 26))), '2026-10-26') // Monday
  })

  test('month end and day ranges', () => {
    assert.equal(toDateKey(endOfMonth(new Date(2028, 1, 10))), '2028-02-29') // leap year
    assert.deepEqual(dateKeysBetween('2026-10-30', '2026-11-02'), [
      '2026-10-30',
      '2026-10-31',
      '2026-11-01',
      '2026-11-02',
    ])
    assert.equal(toDateKey(addDays(new Date(2026, 11, 31), 1)), '2027-01-01')
  })
})

describe('periodStats', () => {
  test('daily goal counts only days up to today', () => {
    const done = new Set(['2026-10-26', '2026-10-28'])
    // Week Mon 26 – Sun 1, today is Wed 28 → 3 due days, 2 done.
    assert.deepEqual(periodStats(goal(), done, '2026-10-26', '2026-11-01', '2026-10-28'), { due: 3, done: 2 })
  })

  test('daily goal respects its own start and end dates', () => {
    const g = goal({ startDate: '2026-10-27', endDate: '2026-10-29' })
    assert.deepEqual(periodStats(g, new Set(), '2026-10-26', '2026-11-01', '2026-11-01'), { due: 3, done: 0 })
  })

  test('goal not started yet has nothing due', () => {
    const g = goal({ startDate: '2026-12-01' })
    assert.deepEqual(periodStats(g, new Set(), '2026-10-26', '2026-11-01', '2026-10-28'), { due: 0, done: 0 })
  })

  test('weekly goal: one per week, done on any day of that week', () => {
    const g = goal({ frequency: 'weekly' })
    // October 2026 touches weeks starting Sep 28, Oct 5, 12, 19, 26 → 5 weeks.
    // Done in the week of Oct 5 and, via Nov 1, the week of Oct 26.
    const done = new Set(['2026-10-07', '2026-11-01'])
    assert.deepEqual(periodStats(g, done, '2026-10-01', '2026-10-31', '2026-11-15'), { due: 5, done: 2 })
  })
})

describe('isGoalInRange and dayCompletion', () => {
  test('range overlap', () => {
    assert.equal(isGoalInRange(goal({ endDate: '2026-10-25' }), '2026-10-26', '2026-11-01'), false)
    assert.equal(isGoalInRange(goal({ startDate: '2026-11-01' }), '2026-10-26', '2026-11-01'), true)
  })

  test('heatmap counts daily goals only', () => {
    const goals = [goal({ id: 'a' }), goal({ id: 'b' }), goal({ id: 'w', frequency: 'weekly' })]
    const doneDatesByGoal = new Map([['a', new Set(['2026-10-28'])]])
    assert.deepEqual(dayCompletion(goals, doneDatesByGoal, '2026-10-28'), { due: 2, done: 1 })
  })
})

describe('shadeLevel and sinceStartStats', () => {
  test('shade goes from none to all done', () => {
    assert.equal(shadeLevel({ due: 4, done: 0 }), 0)
    assert.equal(shadeLevel({ due: 4, done: 1 }), 1)
    assert.equal(shadeLevel({ due: 4, done: 2 }), 2)
    assert.equal(shadeLevel({ due: 4, done: 4 }), 3)
  })

  test('counts every goal from its own start date to today', () => {
    // Today is Wed 28 Oct. Daily from Mon 26 → 3 due. Weekly from Oct 19 → 2 weeks.
    // A daily goal that starts tomorrow adds nothing.
    const goals = [
      goal({ id: 'd', startDate: '2026-10-26' }),
      goal({ id: 'w', frequency: 'weekly', startDate: '2026-10-19' }),
      goal({ id: 'later', startDate: '2026-10-29' }),
    ]
    const doneDatesByGoal = new Map([
      ['d', new Set(['2026-10-26', '2026-10-28'])],
      ['w', new Set(['2026-10-20'])],
    ])
    assert.deepEqual(sinceStartStats(goals, doneDatesByGoal, '2026-10-28'), { due: 5, done: 3 })
  })

  test('nothing due gives zeros', () => {
    assert.deepEqual(sinceStartStats([], new Map(), '2026-10-28'), { due: 0, done: 0 })
  })
})

describe('streakStats', () => {
  const goals = [goal({ startDate: '2026-10-20' }), goal({ id: 'g2', startDate: '2026-10-20' })]
  const both = (...dates) => new Map([['g1', new Set(dates)], ['g2', new Set(dates)]])

  test('counts complete days up to today; an unfinished today does not break it', () => {
    const doneDatesByGoal = both('2026-10-20', '2026-10-21', '2026-10-23', '2026-10-24', '2026-10-25')
    const stats = streakStats(goals, doneDatesByGoal, '2026-10-26')
    assert.equal(stats.current, 3)
    assert.equal(stats.best, 3)
    assert.deepEqual([...stats.streakDays].sort(), ['2026-10-20', '2026-10-21', '2026-10-23', '2026-10-24', '2026-10-25'])
  })

  test('a day with one goal left undone breaks the streak', () => {
    const doneDatesByGoal = both('2026-10-20', '2026-10-22')
    doneDatesByGoal.get('g1').add('2026-10-21')
    const stats = streakStats(goals, doneDatesByGoal, '2026-10-22')
    assert.equal(stats.current, 1)
    assert.equal(stats.best, 1)
    assert.equal(stats.streakDays.size, 0) // runs of one day are not marked
  })

  test('a day with no daily goals due is skipped, not a break', () => {
    const gapGoals = [goal({ startDate: '2026-10-20', endDate: '2026-10-21' }), goal({ id: 'g2', startDate: '2026-10-23' })]
    const doneDatesByGoal = new Map([
      ['g1', new Set(['2026-10-20', '2026-10-21'])],
      ['g2', new Set(['2026-10-23', '2026-10-24'])],
    ])
    const stats = streakStats(gapGoals, doneDatesByGoal, '2026-10-24')
    assert.equal(stats.current, 4)
    assert.equal(stats.best, 4)
    assert.equal(stats.streakDays.has('2026-10-22'), false) // the empty day itself isn't marked
  })

  test('weekly goals are ignored', () => {
    const stats = streakStats([goal({ frequency: 'weekly' })], new Map(), '2026-10-24')
    assert.deepEqual(stats, { current: 0, best: 0, streakDays: new Set(), events: [], freezes: 0, goodDays: [], missedDays: [] })
  })

  test('80% of the day is enough when percentNeeded is 80', () => {
    const five = ['a', 'b', 'c', 'd', 'e'].map((id) => goal({ id, startDate: '2026-10-20' }))
    const doneDatesByGoal = new Map(five.map((g) => [g.id, new Set(g.id === 'e' ? [] : ['2026-10-20'])]))
    assert.equal(streakStats(five, doneDatesByGoal, '2026-10-20').current, 0) // 4 of 5 isn't 100%
    assert.equal(streakStats(five, doneDatesByGoal, '2026-10-20', { percentNeeded: 80 }).current, 1)
    // 1 of 2 is only 50%.
    const two = new Map([['g1', new Set(['2026-10-20'])], ['g2', new Set()]])
    assert.equal(streakStats(goals, two, '2026-10-21', { percentNeeded: 80 }).best, 0)
  })

  test('rewards every N streak days, punishment when a streak breaks', () => {
    const doneDatesByGoal = both('2026-10-20', '2026-10-21', '2026-10-22', '2026-10-23', '2026-10-25')
    // 24th missed (breaks a 4-day run), 26th missed (breaks the 1-day run of the 25th), 27th is today.
    const { events } = streakStats(goals, doneDatesByGoal, '2026-10-27', { rewardEvery: 2 })
    assert.deepEqual(events, [
      { kind: 'reward', date: '2026-10-21' },
      { kind: 'reward', date: '2026-10-23' },
      { kind: 'punishment', date: '2026-10-24' },
      { kind: 'punishment', date: '2026-10-26' },
    ])
  })
})

describe('stakeEvents', () => {
  const events = [
    { kind: 'reward', date: '2026-10-21' },
    { kind: 'punishment', date: '2026-10-24' },
    { kind: 'reward', date: '2026-10-27' },
  ]

  test('only events since the stakes were set, newest first', () => {
    const stakes = { reward: 'Spa day', punishment: 'Skip tea for 7 days', since: '2026-10-22' }
    assert.deepEqual(stakeEvents(stakes, events), [events[2], events[1]])
  })

  test('an empty punishment has no events, and no stakes means none at all', () => {
    assert.deepEqual(stakeEvents({ reward: 'Spa day', punishment: '', since: '2026-10-01' }, events), [events[2], events[0]])
    assert.deepEqual(stakeEvents(null, events), [])
  })
})

describe('goalStreak', () => {
  test('daily: counts days in a row, an unfinished today does not break it', () => {
    const dates = new Set(['2026-10-01', '2026-10-02', '2026-10-03', '2026-10-05', '2026-10-06'])
    assert.deepEqual(goalStreak(goal(), dates, '2026-10-07'), { current: 2, best: 3, unit: 'day', doneNow: false })
    dates.add('2026-10-07')
    assert.deepEqual(goalStreak(goal(), dates, '2026-10-07'), { current: 3, best: 3, unit: 'day', doneNow: true })
  })

  test('daily: a missed yesterday resets the current streak', () => {
    const dates = new Set(['2026-10-01', '2026-10-02'])
    assert.equal(goalStreak(goal(), dates, '2026-10-04').current, 0)
    assert.equal(goalStreak(goal(), dates, '2026-10-04').best, 2)
  })

  test('weekly: counts weeks in a row, this week still open', () => {
    // Weeks starting 28 Sep, 5 Oct, 12 Oct done; 19 Oct (this week) not yet.
    const weekly = goal({ frequency: 'weekly' })
    const dates = new Set(['2026-10-01', '2026-10-07', '2026-10-18'])
    assert.deepEqual(goalStreak(weekly, dates, '2026-10-21'), { current: 3, best: 3, unit: 'week', doneNow: false })
    // Week of 19 Oct missed, now in the week of 26 Oct.
    assert.equal(goalStreak(weekly, dates, '2026-10-27').current, 0)
  })
})

describe('nextMilestone', () => {
  test('the next step up, then every 365 days or 52 weeks', () => {
    assert.equal(nextMilestone(0, 'day'), 3)
    assert.equal(nextMilestone(3, 'day'), 7)
    assert.equal(nextMilestone(365, 'day'), 730)
    assert.equal(nextMilestone(1, 'week'), 2)
    assert.equal(nextMilestone(60, 'week'), 104)
  })
})

describe('goals done several days a week', () => {
  const g = goal({ frequency: 'weekly', timesPerWeek: 3 })

  test('the week counts only once enough days are done', () => {
    const two = new Set(['2026-10-26', '2026-10-27'])
    const three = new Set([...two, '2026-10-29'])
    assert.equal(isDoneForPeriod(g, two, '2026-10-29', '2026-10-26'), false)
    assert.equal(isDoneForPeriod(g, three, '2026-10-29', '2026-10-26'), true)
    assert.deepEqual(periodStats(g, two, '2026-10-26', '2026-11-01', '2026-11-01'), { due: 1, done: 0 })
    assert.deepEqual(periodStats(g, three, '2026-10-26', '2026-11-01', '2026-11-01'), { due: 1, done: 1 })
  })

  test('a goal that started late in the week needs no more days than it had', () => {
    const late = goal({ frequency: 'weekly', timesPerWeek: 3, startDate: '2026-10-31' })
    const done = new Set(['2026-10-31', '2026-11-01'])
    assert.equal(goalStreak(late, done, '2026-11-02').current, 1)
  })
})

describe('daily minimum', () => {
  const core = goal({ id: 'core', coreSince: '2026-10-03' })
  const other = goal({ id: 'other' })

  test('only the minimum counts, from the day it was chosen', () => {
    const done = new Map([
      ['core', new Set(['2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04'])],
      ['other', new Set(['2026-10-01'])],
    ])
    // Oct 2 still needs both goals, so it breaks; Oct 3 and 4 need only the core one.
    assert.equal(streakStats([core, other], done, '2026-10-04').current, 2)
    assert.equal(streakStats([core, other], done, '2026-10-02').current, 1)
  })

  test('taking a goal out keeps the days it counted', () => {
    const taken = { ...core, coreUntil: '2026-10-03' }
    assert.equal(isInMinimum(taken), false)
    assert.equal(isCoreOn(taken, '2026-10-03'), true)
    assert.equal(isCoreOn(taken, '2026-10-04'), false)
  })

  test('dates saved for each change', () => {
    const save = (values) => minimumDates({ frequency: 'daily', ...values }, '2026-10-10', '2026-10-09')
    assert.deepEqual(save({ inMinimum: true }), { coreSince: '2026-10-10', coreUntil: null })
    assert.deepEqual(save({ inMinimum: true, coreSince: '2026-10-01' }), { coreSince: '2026-10-01', coreUntil: null })
    assert.deepEqual(save({ inMinimum: false, coreSince: '2026-10-01' }), { coreSince: '2026-10-01', coreUntil: '2026-10-09' })
    // Put back the same day: nothing is lost. Put back later: it starts again.
    assert.deepEqual(save({ inMinimum: true, coreSince: '2026-10-01', coreUntil: '2026-10-09' }), { coreSince: '2026-10-01', coreUntil: null })
    const again = save({ inMinimum: true, coreSince: '2026-10-01', coreUntil: '2026-10-05' })
    assert.deepEqual(again, { coreSince: '2026-10-10', coreUntil: null, corePast: ['2026-10-01/2026-10-05'] })
    // The earlier spell still counts after the break, and survives leaving again.
    assert.equal(isCoreOn(again, '2026-10-03'), true)
    assert.equal(isCoreOn(again, '2026-10-07'), false)
    assert.deepEqual(save({ ...again, inMinimum: false }).corePast, ['2026-10-01/2026-10-05'])
    assert.deepEqual(minimumDates({ frequency: 'weekly', inMinimum: true }, '2026-10-10', '2026-10-09'), { coreSince: null, coreUntil: null })
  })
})

describe('freezes', () => {
  const run = (done, today) =>
    streakStats([goal()], new Map([['g1', new Set(done)]]), today, { freezesFrom: '2026-10-01' })

  test('seven good days earn one, which covers a missed day', () => {
    const week = dateKeysBetween('2026-10-01', '2026-10-07')
    const stats = run([...week, '2026-10-09'], '2026-10-09')
    assert.equal(stats.current, 8)
    assert.equal(stats.freezes, 0)
    assert.deepEqual(stats.missedDays, [])
  })

  test('with none saved the streak breaks, and at most two are held', () => {
    assert.deepEqual(run(['2026-10-01'], '2026-10-03').missedDays, ['2026-10-02'])
    assert.equal(run(dateKeysBetween('2026-10-01', '2026-10-28'), '2026-10-28').freezes, 2)
  })
})

describe('rewards', () => {
  const reward = { days: 3, startedOn: '2026-10-02' }

  test('good days count from the start, and a miss pushes by 7', () => {
    const progress = rewardProgress(reward, ['2026-10-01', '2026-10-02', '2026-10-04'], ['2026-10-03'])
    assert.deepEqual(progress, { done: 2, target: 10, toGo: 8, pushed: 7 })
  })

  test('a miss after it is earned changes nothing', () => {
    const progress = rewardProgress(reward, ['2026-10-02', '2026-10-03', '2026-10-04'], ['2026-10-05'])
    assert.equal(progress.toGo, 0)
    assert.equal(progress.pushed, 0)
  })

  test('the days drawn stay within the band for the cost', () => {
    assert.equal(drawDays(200, () => 0), 8)
    assert.equal(drawDays(200, () => 0.999), 12)
    assert.equal(drawDays(201, () => 0), 13)
    assert.equal(drawDays(9000, () => 0.999), 90)
  })

  test('the nearest reward is named', () => {
    const rewards = [{ ...reward, days: 9, cost: 50 }, { ...reward, cost: 500 }]
    assert.equal(nearestReward(rewards, [], []).reward.cost, 500)
    assert.equal(nearestReward([], [], []), null)
  })
})

describe('focus timer', () => {
  test('a long break every fourth focus session', () => {
    assert.equal(nextMode('focus', 1), 'short')
    assert.equal(nextMode('focus', 4), 'long')
    assert.equal(nextMode('long', 4), 'focus')
    assert.equal(formatClock(secondsFor(0, 'focus')), '25:00')
  })
})

describe('counter goals', () => {
  const water = { period: 'day', target: 3000, since: '2026-12-23', days: { '2026-12-23': 3000, '2026-12-26': 750 } }

  test('each day has its own count, and weeks and months add theirs up', () => {
    assert.equal(periodTotal(water, '2026-12-26'), 750)
    assert.equal(periodTotal(water, '2026-12-27'), 0)
    const days = { '2026-11-30': 1, '2026-12-21': 2, '2026-12-27': 3, '2026-12-28': 4 }
    assert.equal(periodTotal({ period: 'week', days }, '2026-12-26'), 5)
    assert.equal(periodTotal({ period: 'month', days }, '2026-12-26'), 9)
  })

  test('only past days since it was added can be missed', () => {
    assert.equal(isMetOn(water, '2026-12-23'), true)
    assert.equal(isMissedOn(water, '2026-12-22', '2026-12-26'), false)
    assert.equal(isMissedOn(water, '2026-12-24', '2026-12-26'), true)
    assert.equal(isMissedOn(water, '2026-12-26', '2026-12-26'), false)
    assert.equal(isMissedOn({ ...water, period: 'week' }, '2026-12-24', '2026-12-26'), false)
  })

  test('water is listed before its first glass', () => {
    assert.deepEqual(listCounters([], '2026-12-26').map((counter) => counter.id), ['water'])
  })

  test('amounts read naturally', () => {
    assert.equal(amountText({ unit: 'ml', target: 3000 }, 1250), '1.25 of 3 L')
    assert.equal(amountText({ unit: '₹', target: 10000 }, 500), '₹500 of ₹10000')
    assert.equal(amountText({ unit: 'pages', target: 20 }, 5), '5 of 20 pages')
  })

  test('a missed task needs a reason and a next step', () => {
    assert.equal(isLessonComplete({ reason: 'Forgot', next: 'Set an alarm' }), true)
    assert.equal(isLessonComplete({ reason: 'Forgot', next: '  ' }), false)
    assert.equal(isLessonComplete(undefined), false)
  })
})

describe('tutorial', () => {
  const steps = [{ since: 1 }, { since: 2 }]

  test('new accounts see everything, others only what is new', () => {
    assert.equal(stepsAfter(0, steps).length, 2)
    assert.deepEqual(stepsAfter(1, steps), [{ since: 2 }])
    assert.equal(stepsAfter(LATEST_VERSION).length, 0)
  })
})

describe('planning helpers', () => {
  test('the next period follows the average of recent cycles', () => {
    assert.equal(estimatePeriod([]), null)
    assert.equal(estimatePeriod([{ start: '2026-12-01' }]).next, '2026-12-29')
    const three = [{ start: '2026-10-01' }, { start: '2026-10-31' }, { start: '2026-11-28' }]
    assert.equal(estimatePeriod(three).next, '2026-12-27')
  })

  test('bad period entries are refused', () => {
    const saved = [{ start: '2026-12-01', end: '2026-12-05' }]
    assert.equal(periodError('2026-11-01', '2026-11-04', saved, '2026-12-26'), '')
    assert.match(periodError('2026-12-04', '2026-12-06', saved, '2026-12-26'), /overlap/)
    assert.match(periodError('2026-12-27', '2026-12-27', saved, '2026-12-26'), /past 12 months/)
    assert.match(periodError('2026-11-01', '2026-11-20', saved, '2026-12-26'), /14 days/)
  })

  test('suggestions, pictures and points', () => {
    assert.equal(suggestSteps('Get an SDE job').steps.weekly.length, 2)
    assert.equal(suggestSteps('Learn Kannada').category, 'Learning')
    assert.deepEqual(suggestSteps('Learn Kannada').steps.daily, [{ text: 'Learn Kannada: 15 minutes practice', times: 1 }])
    assert.equal(suggestSteps('Learn Kannada').steps.weekly[0].text, 'Learn Kannada: 1 conversation with a person')
    // Conversations are for languages, not for everything you learn.
    assert.deepEqual(suggestSteps('Learn to swim').steps.weekly[0], { text: 'Learn to swim: Exercise', times: 3 })
    assert.deepEqual(suggestSteps('Learn the piano').steps.weekly, [{ text: 'Learn the piano: Finish one lesson', times: 2 }])
    assert.equal(suggestSteps('Something else').steps.once.length, 1)
    assert.equal(suggestTheme('Trip to Goa'), 2)
    assert.equal(suggestTheme('Something'), 7)
    assert.deepEqual(pointsFor(6), { points: 120, level: 2 })
  })

  test('your own steps stay, and no more are ticked than fit', () => {
    const own = { text: 'Call Asha', on: true, own: true }
    const before = [{ text: 'an old suggestion', on: true }, own, { text: ' ', on: true, own: true }]
    const suggested = ['a', 'b', 'c'].map((text) => ({ text, times: 1 }))
    assert.deepEqual(stepRows(suggested, before, 3), [
      { text: 'a', times: 1, on: true },
      { text: 'b', times: 1, on: true },
      { text: 'c', times: 1, on: false },
      own,
    ])
  })

  test('the ticked steps, daily ones first, then weekly, then once', () => {
    const row = (text, on = true, times = 1) => ({ text, on, times })
    const rows = { weekly: [row('run', true, 3), row('plan', false)], daily: [row(' stretch ')], once: [row('buy shoes'), row(' ')] }
    assert.deepEqual(
      pickedSteps(rows).map((step) => [step.text, step.frequency, step.times]),
      [['stretch', 'daily', 1], ['run', 'weekly', 3], ['buy shoes', 'once', 1]],
    )
  })
})

describe('big goals', () => {
  test('pictures join their plan by link or old title; the rest stay loose', () => {
    const plans = [
      { id: 'p1', title: 'Job', weekly: ['a', 'b'], done: { '2026-12-21': [0] }, goalIds: ['g', 'gone'] },
      { id: 'p2', title: 'Kannada', weekly: [], done: {}, goalIds: [] },
    ]
    const cards = [
      { id: 'c1', title: 'Office', theme: 3, planId: 'p1' },
      { id: 'c2', title: 'Kannada', theme: 2 },
      { id: 'c3', title: 'Flat', theme: 1 },
    ]
    const { bigGoals, loose } = joinBigGoals(plans, cards, [{ id: 'g', frequency: 'daily' }], new Set(['g']), '2026-12-21')
    assert.deepEqual(bigGoals.map((big) => [big.theme, stepsDone(big)]), [[3, ['This week 1 of 2', 'Today 1 of 1']], [2, []]])
    assert.deepEqual(loose.map((card) => card.id), ['c3'])
  })

  const plan = { id: 'p', title: 'Run', weekly: [], done: {}, goalIds: ['shoes', 'gone', 'walk', 'run'] }
  const goals = [
    { id: 'other', frequency: 'weekly' },
    { id: 'run', frequency: 'weekly' },
    { id: 'walk', frequency: 'weekly' },
    { id: 'shoes', frequency: 'once' },
  ]

  test('only its own steps that still exist count, each with its own kind', () => {
    const { bigGoals } = joinBigGoals([plan], [], goals, new Set(['walk', 'other']), '2026-12-21')
    const { week, today, once } = bigGoals[0]
    assert.deepEqual([week, today, once], [{ done: 1, total: 2 }, { done: 0, total: 0 }, { done: 0, total: 1 }])
    assert.deepEqual(stepsDone(bigGoals[0]), ['This week 1 of 2', 'Just once 0 of 1'])
  })

  test('its steps are listed in the order you gave them', () => {
    assert.deepEqual(stepsOf(plan, goals).map((goal) => goal.id), ['run', 'walk', 'shoes'])
  })
})

describe('goals you do once', () => {
  const goal = { id: 'g', frequency: 'once', status: 'active', startDate: '2026-12-01', updatedAt: new Date(2026, 11, 22) }
  const done = { ...goal, status: 'completed' }

  test('it is done once it is finished, and never comes back', () => {
    assert.equal(isDoneForPeriod(goal, new Set(), '2026-12-26', '2026-12-21'), false)
    assert.equal(isDoneForPeriod(done, new Set(['2026-12-02']), '2026-12-26', '2026-12-21'), true)
    // "Finish this goal" leaves no tick.
    assert.equal(isDoneForPeriod(done, new Set(), '2026-12-26', '2026-12-21'), true)
  })

  test('it stays in sight for the rest of its week', () => {
    assert.equal(isFinishedSince(done, new Date(2026, 11, 21)), true)
    assert.equal(isFinishedSince(done, new Date(2026, 11, 28)), false)
    assert.equal(isFinishedSince(goal, new Date(2026, 11, 21)), false)
  })

  test('it counts as one step of its big goal', () => {
    const plan = { endDate: '2026-12-31', weekly: [], done: {} }
    const daily = { id: 'd', frequency: 'daily', startDate: '2026-12-29' }
    assert.equal(planProgress(plan, [goal, daily], new Map(), '2026-12-29'), 0)
    assert.equal(planProgress(plan, [done, daily], new Map(), '2026-12-29'), 25)
  })
})

describe('rewards on a big goal', () => {
  const plan = { endDate: '2027-01-10', weekly: ['apply'], done: { '2026-12-28': [0] } }
  const goal = { id: 'g', startDate: '2026-12-28' }

  test('steps done out of every step until the end date, rounded down', () => {
    // 2 weekly steps and 14 days; 1 step and 7 days done.
    const dates = new Map([['g', new Set(dateKeysBetween('2026-12-28', '2027-01-03'))]])
    assert.equal(planProgress(plan, [goal], dates, '2026-12-28'), 50)
    assert.equal(planProgress(plan, [goal], new Map(), '2026-12-28'), 6)
  })

  test('a weekly step counts once for each week, when its days are met', () => {
    const weekly = (id, timesPerWeek) => ({ id, frequency: 'weekly', timesPerWeek, startDate: '2026-12-30' })
    const dates = new Map([
      ['once', new Set(['2026-12-31'])],
      ['twice', new Set(['2026-12-30', '2027-01-05', '2027-01-06'])],
    ])
    // Made on a Wednesday: two weeks for each step, and one of them met by each.
    assert.equal(planProgress({ endDate: '2027-01-10', weekly: [], done: {} }, [weekly('once', 1), weekly('twice', 2)], dates, '2026-12-30'), 50)
  })

  test('nothing to count without an end date', () => {
    assert.equal(planProgress({ ...plan, endDate: '' }, [goal], new Map(), '2026-12-28'), null)
  })
})

describe('the group’s shared deal', () => {
  const stamp = (key) => ({ toDate: () => new Date(`${key}T12:00:00`) })
  const goals = [{ id: 'run', frequency: 'daily', startDate: '2026-12-01', endDate: null, createdAt: stamp('2026-12-01') }]
  const members = [
    { id: 'a', name: 'Asha', joinedAt: stamp('2026-12-01') },
    { id: 'r', name: 'Ravi', joinedAt: stamp('2027-01-01') },
  ]
  const checkins = (uid, from, to) => dateKeysBetween(from, to).map((date) => ({ goalId: 'run', uid, date }))

  test('all win only when everyone reaches the mark, joiners from their first day', () => {
    // Ravi joined on Friday, so 3 days are theirs to do.
    const done = [...checkins('a', '2026-12-28', '2027-01-02'), ...checkins('r', '2027-01-01', '2027-01-03')]
    const result = weekResult(goals, members, done, '2026-12-28', 80, '2027-01-04')
    assert.deepEqual(result.rows.map((row) => row.percent), [85, 100])
    assert.equal(result.won, true)
    assert.deepEqual(weekResult(goals, members, done, '2026-12-28', 90, '2027-01-04').short.map((row) => row.name), ['Asha'])
  })

  test('a weekly goal counts once, and only from the day the group started', () => {
    const weekly = [{ ...goals[0], frequency: 'weekly', startDate: '2026-12-30' }]
    const daily = [{ ...goals[0], startDate: '2026-12-30' }]
    const done = checkins('a', '2026-12-30', '2026-12-31')
    assert.equal(weekResult(weekly, members.slice(0, 1), done, '2026-12-28', 80, '2027-01-04').rows[0].percent, 100)
    assert.equal(weekResult(daily, members.slice(0, 1), done, '2026-12-28', 80, '2027-01-04').rows[0].percent, 40)
  })

  test('only finished weeks from the start of the weekly rule are judged', () => {
    const stakes = { reward: 'Pizza', punishment: 'Squats', need: 80, since: '2026-10-01' }
    assert.deepEqual(pastWeeks(goals, members, [], stakes, '2026-12-30'), [])
    const weeks = pastWeeks(goals, members, [], stakes, '2027-01-12')
    assert.deepEqual(weeks.map((week) => [week.date, week.kind]), [['2027-01-10', 'punishment'], ['2027-01-03', 'punishment']])
  })
})

describe('a new pass mark', () => {
  test('finished weeks keep the mark they were judged by', () => {
    const before = { need: 80 }
    const earlier = earlierNeeds(before, 60, '2027-01-11')
    assert.deepEqual(earlier, { '2027-01-11': 80 })
    assert.deepEqual(earlierNeeds({ need: 60, earlier }, 50, '2027-01-11'), earlier)
    const stakes = { need: 60, earlier }
    assert.equal(needFor(stakes, '2027-01-04'), 80)
    assert.equal(needFor(stakes, '2027-01-11'), 60)
    assert.deepEqual(earlierNeeds(null, 70, '2027-01-11'), {})
  })

  test('a broken stored mark is ignored', () => {
    for (const mark of [{ toString: 1 }, 'ninety', 0, 101]) {
      assert.equal(needFor({ need: 60, earlier: { '2027-01-11': mark } }, '2027-01-04'), 60)
    }
  })
})

describe('weekly goals in the evening check-in', () => {
  const weekly = { startDate: '2026-12-01', frequency: 'weekly' }
  const needed = (goal, done, today) => isNeededToday(goal, new Set(done), today, '2026-12-21')

  test('asked only when the week can’t be met without today', () => {
    assert.equal(needed(weekly, [], '2026-12-21'), false)
    assert.equal(needed(weekly, [], '2026-12-27'), true)
    assert.equal(needed(weekly, ['2026-12-22'], '2026-12-27'), false)
    const thrice = { ...weekly, timesPerWeek: 3 }
    assert.equal(needed(thrice, [], '2026-12-25'), true)
    // Already out of reach: not asked again.
    assert.equal(needed(thrice, [], '2026-12-26'), false)
  })
})
