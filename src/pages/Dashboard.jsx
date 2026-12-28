// Rendered inside ProtectedRoute, so `user` is always set here.
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Counters from '../components/Counters'
import DailyWin from '../components/DailyWin'
import EmptyState from '../components/EmptyState'
import GettingStarted from '../components/GettingStarted'
import { CategoryIcon, GridIcon, UserIcon } from '../components/Icons'
import LoadError from '../components/LoadError'
import MonthView from '../components/MonthView'
import RewardProgress from '../components/RewardProgress'
import RewardsView from '../components/RewardsView'
import TodayGoalItem from '../components/TodayGoalItem'
import SexQuestion from '../components/SexQuestion'
import Skeleton from '../components/Skeleton'
import StarBurst from '../components/StarBurst'
import StreakCard from '../components/StreakCard'
import WeekView from '../components/WeekView'
import { useAuth } from '../hooks/useAuth'
import { useGoals } from '../hooks/useGoals'
import { useLoad } from '../hooks/useLoad'
import { useTimer } from '../hooks/useTimer'
import { useMyGroupGoals } from '../hooks/useMyGroupGoals'
import { useToday } from '../hooks/useToday'
import { useProgressRange } from '../hooks/useProgressRange'
import { getFirestoreErrorMessage } from '../services/goalService'
import { checkIn, getGroupErrorMessage, memberName, undoCheckIn } from '../services/groupService'
import { markGoalDone, undoGoalDone } from '../services/progressService'
import { getRewards } from '../services/rewardService'
import { getSessions } from '../services/sessionService'
import { addDays, daysText, startOfWeek, toDateKey } from '../utils/dates'
import { isCoreOn } from '../utils/minimum'
import { initialsOf } from '../utils/names'
import { isDoneForPeriod, isGoalDueOn, weekCount } from '../utils/progress'
import { FREEZES_FROM, nearestReward } from '../utils/rewards'
import { pointsFor } from '../utils/planning'
import { isGoalInRange, streakStats } from '../utils/stats'
import BackLink from '../components/BackLink'
import { getPlans } from '../services/personalService'

const ALL = 'All'
// Group goals are listed under this name in the category selector.
const GROUPS = 'Groups'
// With this many goals or fewer, a filter takes more room than it saves.
const NO_FILTER_UP_TO = 8

// Dashboard tabs. The choice lives in the URL (?view=week) so a refresh keeps it.
const VIEWS = { today: 'Today', week: 'Week', month: 'Month', rewards: 'Rewards' }

const todayFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

function greetingFor(hour) {
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function Dashboard() {
  const { user } = useAuth()
  const today = useToday()
  const todayKey = toDateKey(today)
  const weekStartKey = toDateKey(startOfWeek(today))
  // Read the clock once when the page mounts, not on every re-render.
  const [hour] = useState(() => new Date().getHours())

  const [searchParams, setSearchParams] = useSearchParams()
  const viewParam = searchParams.get('view')
  const view = Object.hasOwn(VIEWS, viewParam ?? '') ? viewParam : 'today'

  function setView(value) {
    setSearchParams(value === 'today' ? {} : { view: value })
  }

  const { goals, loading: goalsLoading, error: goalsError } = useGoals(user.uid)
  const todaysGoals = goals.filter((goal) => isGoalDueOn(goal, todayKey))
  const {
    doneDatesByGoal,
    updateDoneDates,
    loading: progressLoading,
    error: progressError,
  } = useProgressRange(
    user.uid,
    // Every date, for the streak. Reloads on coming back from another tab, which may have changed days.
    view === 'today' ? goals.filter((goal) => goal.status === 'active').map((goal) => goal.id) : [],
    '0000-01-01',
    todayKey,
  )

  // Goals from your groups, with only your own check-ins this week.
  const {
    items: groupItems,
    setItems: setGroupItems,
    loading: groupsLoading,
    error: groupsError,
  } = useMyGroupGoals(user.uid, weekStartKey)

  const [selectedCategory, setSelectedCategory] = useState(ALL)
  const [busyKey, setBusyKey] = useState(null)
  const [actionError, setActionError] = useState('')
  // Goes up on each thing worth celebrating; a new key replays the stars.
  const [celebrations, setCelebrations] = useState(0)
  const celebrate = () => setCelebrations((count) => count + 1)

  const timer = useTimer()
  const plans = useLoad(`plans|${user.uid}`, () => getPlans(user.uid), [])
  const rewards = useLoad(`rewards|${user.uid}|${view}`, () => getRewards(user.uid), [])
  const sessions = useLoad(
    `sessions|${user.uid}|${todayKey}|${timer.saved}`,
    () => getSessions(user.uid, todayKey, todayKey),
    [],
  )

  // The timer may tick a goal while this page is open. Add each such tick to the
  // loaded dates once, so it can be unticked like any other. Ticks from before
  // the page opened are already in what was loaded.
  const appliedTick = useRef(timer.ticked)
  useEffect(() => {
    if (progressLoading || !timer.ticked || timer.ticked === appliedTick.current) return
    appliedTick.current = timer.ticked
    const { goalId, date } = timer.ticked
    updateDoneDates(goalId, (dates) => new Set([...dates, date]))
    // `updateDoneDates` is new on every render; only a new tick matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer.ticked, progressLoading])

  // Stats are calculated from state on every render, never stored.
  function doneDatesFor(goal) {
    return doneDatesByGoal.get(goal.id) ?? new Set()
  }

  // One list for today: your goals, then your groups' goals (filed under "Groups").
  // `group` is set for group goals.
  const entries = [
    ...todaysGoals.map((goal) => ({ key: goal.id, goal, doneDates: doneDatesFor(goal), group: null })),
    ...groupItems
      .filter((item) => isGoalInRange(item.goal, todayKey, todayKey))
      .map((item) => ({
        key: `group-${item.group.id}-${item.goal.id}`,
        goal: { ...item.goal, category: GROUPS },
        doneDates: item.doneDates,
        group: item.group,
      })),
  ]

  // Nothing more to do today: ticked today, or a weekly goal already met.
  function isDone(entry) {
    return entry.doneDates.has(todayKey) || isDoneForPeriod(entry.goal, entry.doneDates, todayKey, weekStartKey)
  }

  // Your own goals only: group goals have no daily minimum.
  function isMinimum(entry) {
    return !entry.group && isCoreOn(entry.goal, todayKey)
  }

  async function handleToggle(entry, done) {
    const { goal, group } = entry
    setActionError('')
    setBusyKey(entry.key)
    try {
      if (group) {
        if (done) await checkIn(group.id, goal.id, todayKey, { id: user.uid, name: memberName(user) }, '')
        else await undoCheckIn(group.id, goal.id, todayKey, user.uid)
        setGroupItems((previous) =>
          previous.map((item) => {
            if (item.group.id !== group.id || item.goal.id !== goal.id) return item
            const doneDates = new Set(item.doneDates)
            if (done) doneDates.add(todayKey)
            else doneDates.delete(todayKey)
            return { ...item, doneDates }
          }),
        )
      } else {
        if (done) await markGoalDone(user.uid, goal.id, todayKey)
        else await undoGoalDone(user.uid, goal.id, todayKey)
        updateDoneDates(goal.id, (dates) => {
          const next = new Set(dates)
          if (done) next.add(todayKey)
          else next.delete(todayKey)
          return next
        })
      }
      // Stars when this tick is the one that completes the daily minimum.
      const others = minimumEntries.filter((other) => other.key !== entry.key)
      if (done && isMinimum(entry) && others.every(isDone)) celebrate()
    } catch (firestoreError) {
      setActionError(group ? getGroupErrorMessage(firestoreError) : getFirestoreErrorMessage(firestoreError))
    } finally {
      setBusyKey(null)
    }
  }

  const completedCount = entries.filter(isDone).length
  const pendingCount = entries.length - completedCount

  // Category selector: only categories that have goals today.
  const categories = [ALL, ...new Set(entries.map((entry) => entry.goal.category))]
  const showFilter = entries.length > NO_FILTER_UP_TO
  // Without the filter, or without goals left in the chosen category, show all.
  const activeCategory = showFilter && categories.includes(selectedCategory) ? selectedCategory : ALL
  const entriesInCategory =
    activeCategory === ALL ? entries : entries.filter((entry) => entry.goal.category === activeCategory)
  // The daily minimum comes first.
  const pendingEntries = entriesInCategory
    .filter((entry) => !isDone(entry))
    .sort((a, b) => Number(isMinimum(b)) - Number(isMinimum(a)))
  const completedEntries = entriesInCategory.filter(isDone)
  const minimumEntries = entries.filter(isMinimum)
  const hasMinimum = minimumEntries.length > 0
  // With no minimum chosen, the streak needs all of your own daily goals.
  const streakEntries = hasMinimum
    ? minimumEntries
    : entries.filter((entry) => !entry.group && entry.goal.frequency === 'daily')

  const activeGoals = goals.filter((goal) => goal.status === 'active')
  const streak = streakStats(
    activeGoals,
    new Map(activeGoals.map((goal) => [goal.id, doneDatesFor(goal)])),
    todayKey,
    { freezesFrom: FREEZES_FROM },
  )
  const good = new Set(streak.goodDays)
  const weekDots = Array.from({ length: 7 }, (_, day) => good.has(toDateKey(addDays(startOfWeek(today), day))))
  const nextReward = nearestReward(rewards.data, streak.goodDays, streak.missedDays)
  const focusMinutes = sessions.data.reduce((sum, session) => sum + session.minutes, 0)

  const loading = goalsLoading || progressLoading || groupsLoading
  // Then "Create your first goal" is the page's one red button.
  const noGoals = goals.length === 0 && groupItems.length === 0
  // Only Today loads today's progress; elsewhere everything would look pending.
  const badge = view === 'today' && !loading ? pendingCount : 0
  const name = user.displayName || 'there'

  function renderItem(entry) {
    return (
      <TodayGoalItem
        key={entry.key}
        purpose={entry.group ? undefined : plans.data.find((plan) => plan.goalIds.includes(entry.goal.id))}
        goal={entry.goal}
        done={isDone(entry)}
        doneToday={entry.doneDates.has(todayKey)}
        busy={busyKey === entry.key}
        daysThisWeek={weekCount(entry.doneDates, weekStartKey, todayKey)}
        onToggle={(_goal, done) => handleToggle(entry, done)}
        {...(entry.group && { to: `/groups/${entry.group.id}`, label: entry.group.name })}
      />
    )
  }

  function renderCategoryButton(category) {
    const inCategory = category === ALL ? entries : entries.filter((entry) => entry.goal.category === category)
    const left = inCategory.filter((entry) => !isDone(entry)).length
    const active = category === activeCategory

    return (
      <button
        key={category}
        type="button"
        className={`selector-item${active ? ' selector-item-active' : ''}`}
        onClick={() => setSelectedCategory(category)}
        aria-pressed={active}
        aria-label={`${category}: ${left} left`}
      >
        {active ? (
          <>
            <span className="selector-value">{left}</span>
            <span className="selector-text">
              <span className="selector-name">{category}</span>
              <span className="selector-status">{left === 0 ? 'All done' : 'left today'}</span>
            </span>
          </>
        ) : (
          <>
            {category === ALL ? <GridIcon /> : <CategoryIcon category={category} />}
            <span>{category}</span>
          </>
        )}
      </button>
    )
  }

  return (
    <>
      {view !== 'today' && <BackLink to="/" label="Today" />}
      <header className="greeting-header">
        <div>
          <p className="label">{greetingFor(hour)}</p>
          <h1 className="greeting-name">{name}</h1>
          <p className="muted">{todayFormatter.format(today)}</p>
        </div>
        <Link to="/me" className="avatar" aria-label={`Open Me${badge > 0 ? `, ${badge} left today` : ''}`}>
          {initialsOf(name) || <UserIcon size={22} />}
          {badge > 0 && <span className="avatar-badge">{badge}</span>}
        </Link>
      </header>

      <div className="segmented" role="group" aria-label="Dashboard view">
        {Object.entries(VIEWS).map(([value, label]) => (
          <button
            key={value}
            type="button"
            className="segmented-option"
            aria-pressed={view === value}
            onClick={() => setView(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {view === 'today' && !loading && !goalsError && !progressError && !rewards.loading && !rewards.error && (
        <GettingStarted
          uid={user.uid}
          hasGoal={goals.length > 0}
          hasMinimum={goals.some((goal) => goal.coreSince)}
          hasTick={goals.some((goal) => doneDatesFor(goal).size > 0)}
          hasReward={rewards.data.length > 0}
        />
      )}

      {view === 'today' && <SexQuestion />}

      {view === 'today' && actionError && <p className="status status-error page-status">{actionError}</p>}
      {view === 'today' && groupsError && (
        <p className="status status-error page-status">Couldn’t load your group goals. {groupsError}</p>
      )}

      <div className="today-layout">
      {goalsLoading || groupsLoading ? (
        <Skeleton label="Loading your goals…" />
      ) : goalsError ? (
        <LoadError message={goalsError} />
      ) : noGoals && view !== 'week' && view !== 'month' ? (
        <EmptyState
          title="No goals yet"
          message="Create your first goal and start tracking your progress each day."
          action={
            <Link to="/goals/new" className="btn btn-primary">
              Create your first goal
            </Link>
          }
        />
      ) : view === 'week' ? (
        <WeekView uid={user.uid} goals={goals} today={today} />
      ) : view === 'month' ? (
        <MonthView uid={user.uid} goals={goals} today={today} />
      ) : view === 'rewards' ? (
        <RewardsView uid={user.uid} goals={goals} today={today} />
      ) : progressLoading ? (
        <Skeleton label="Loading today’s progress…" />
      ) : progressError ? (
        <LoadError message={progressError} />
      ) : entries.length === 0 ? (
        <EmptyState
          title="Nothing scheduled for today"
          message="None of your active goals or group goals are due today."
          action={
            <Link to="/goals?view=list" className="btn btn-secondary">
              View all goals
            </Link>
          }
        />
      ) : (
        <div className="today-view">
          <div className="today-side">
          <StreakCard
            current={streak.current}
            freezes={streak.freezes}
            done={streakEntries.filter(isDone).length}
            total={streakEntries.length}
            week={weekDots}
            hasMinimum={hasMinimum}
            {...pointsFor(streak.goodDays.length)}
          />
          </div>

          <div className="today-main">
          {showFilter && (
            <>
              <p className="muted">
                {completedCount} of {entries.length} done today
              </p>
              <div className="selector" role="group" aria-label="Filter by category">
                {categories.map(renderCategoryButton)}
              </div>
            </>
          )}

          <div className="dashboard-feed">
            <section className="feed-section">
              <h2 className="section-title">Pending ({pendingEntries.length})</h2>
              {pendingEntries.length === 0 ? (
                <p className="muted">Nothing left here. Great work!</p>
              ) : (
                <ul className="feed-list">{pendingEntries.map(renderItem)}</ul>
              )}
            </section>

            <section className="feed-section">
              <h2 className="section-title">Completed ({completedEntries.length})</h2>
              {completedEntries.length === 0 ? (
                <p className="muted">Nothing completed yet.</p>
              ) : (
                <ul className="feed-list">{completedEntries.map(renderItem)}</ul>
              )}
            </section>
          </div>
          </div>

          <div className="today-extra">
          <DailyWin
            uid={user.uid}
            todayKey={todayKey}
            earned={streakEntries.length > 0 && streakEntries.every(isDone)}
            onStart={celebrate}
          />
          {!rewards.loading && !rewards.error && (
            <Link to="/?view=rewards" className="card nudge">
              {!nextReward
                ? 'Add a reward to work towards'
                : nextReward.toGo === 0
                  ? `You earned ${nextReward.reward.name}! Pick it`
                  : `${daysText(nextReward.toGo, 'more good day')} to earn ${nextReward.reward.name}`}
              {nextReward?.toGo > 0 && <RewardProgress {...nextReward} />}
            </Link>
          )}
          {focusMinutes > 0 && (
            <Link to="/timer" className="card nudge">
              Achieved today: {focusMinutes} focus minutes
            </Link>
          )}
          {today.getDay() === 0 && (
            <Link to="/review" className="card nudge">
              Your Sunday review is ready
            </Link>
          )}
          </div>
        </div>
      )}

      {view === 'today' && !goalsLoading && !goalsError && (
        <Counters uid={user.uid} todayKey={todayKey} onReached={celebrate} />
      )}
      </div>
      {view === 'today' && !loading && (
        <Link to="/goals/new" className={`btn ${noGoals ? 'btn-dark' : 'btn-primary'} btn-block new-goal`}>
          New goal
        </Link>
      )}
      {celebrations > 0 && <StarBurst key={celebrations} />}
    </>
  )
}

export default Dashboard
