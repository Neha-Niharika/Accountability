import { Link, useSearchParams } from 'react-router-dom'
import EmptyState from '../components/EmptyState'
import GoalBoard from '../components/GoalBoard'
import GoalCard from '../components/GoalCard'
import LoadError from '../components/LoadError'
import PlanList from '../components/PlanList'
import { useAuth } from '../hooks/useAuth'
import { useBigGoals } from '../hooks/useBigGoals'
import { useFlashMessage } from '../hooks/useFlashMessage'
import { useGoals } from '../hooks/useGoals'
import { useToday } from '../hooks/useToday'
import { STATUS_LABELS } from '../utils/constants'
import { startOfWeek, toDateKey } from '../utils/dates'

const FILTERS = { all: 'All', ...STATUS_LABELS }

function MyGoals() {
  const { user } = useAuth()
  const { goals, loading, error } = useGoals(user.uid)
  const [message] = useFlashMessage()
  // The filter lives in the URL (?status=completed), so the nav bar and the
  // browser's back button can change it, and a refresh keeps it.
  const [searchParams, setSearchParams] = useSearchParams()
  const statusParam = searchParams.get('status')
  // A status filters the list, so it opens that.
  const view = statusParam ? 'list' : searchParams.get('view')
  const today = useToday()
  const big = useBigGoals(user.uid, goals, toDateKey(today), toDateKey(startOfWeek(today)))
  // The board comes first, unless it is empty and you have goals for the list.
  const boardEmpty = big.bigGoals.length + big.loose.length === 0
  const board = view ? view !== 'list' : !(boardEmpty && goals.length > 0)
  // Without a choice in the address, that is only known once both are loaded.
  const undecided = !view && (loading || big.loading)
  const filter = Object.hasOwn(STATUS_LABELS, statusParam ?? '') ? statusParam : 'all'

  function setFilter(value) {
    setSearchParams(value === 'all' ? { view: 'list' } : { view: 'list', status: value })
  }

  // Derived from state on each render; no need to store it separately.
  const visibleGoals = filter === 'all' ? goals : goals.filter((goal) => goal.status === filter)
  // Then "Create your first goal" is the page's one red button.
  const noGoals = !undecided && !board && !loading && !error && goals.length === 0

  return (
    <>
      <div className="page-header">
        <h1>Goals</h1>
        <Link to="/goals/new" className={`btn ${noGoals ? 'btn-dark' : 'btn-primary'}`}>
          + New goal
        </Link>
      </div>

      {message && <p className="status status-success page-status">{message}</p>}

      <div className="segmented" role="group" aria-label="Goals view">
        <button type="button" className="segmented-option" aria-pressed={!undecided && board} onClick={() => setSearchParams({ view: 'board' })}>
          Board
        </button>
        <button type="button" className="segmented-option" aria-pressed={!undecided && !board} onClick={() => setSearchParams({ view: 'list' })}>
          List
        </button>
      </div>

      {big.error && <p className="status status-error">{big.error}</p>}
      {undecided ? (
        <p className="page-loading">Loading your goals…</p>
      ) : (
      <div className={board ? 'column' : 'columns goals-columns'}>
      {!board && <div className="column">{!big.loading && <PlanList bigGoals={big.bigGoals} />}</div>}

      <div className="column">
      {!board && <h2 className="section-title">All goals and steps</h2>}

      {board ? (
        big.loading || loading ? (
          <p className="page-loading">Loading your board…</p>
        ) : (
          <GoalBoard uid={user.uid} bigGoals={big.bigGoals} loose={big.loose} setCards={big.setCards} />
        )
      ) : loading ? (
        <p className="page-loading">Loading your goals…</p>
      ) : error ? (
        <LoadError message={error} />
      ) : goals.length === 0 ? (
        <EmptyState
          title="No goals yet"
          message="Create your first goal and start tracking your progress each day."
          action={
            <Link to="/goals/new" className="btn btn-primary">
              Create your first goal
            </Link>
          }
        />
      ) : (
        <>
          <div className="filter-tabs" role="group" aria-label="Filter goals">
            {Object.entries(FILTERS).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className="filter-tab"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>

          {visibleGoals.length === 0 ? (
            <p className="muted">No {FILTERS[filter].toLowerCase()} goals.</p>
          ) : (
            <ul className="goal-list">
              {visibleGoals.map((goal) => (
                <GoalCard key={goal.id} goal={goal} purpose={big.bigGoals.find(({ plan }) => plan.goalIds.includes(goal.id))?.plan} />
              ))}
            </ul>
          )}
        </>
      )}
      </div>
      </div>
      )}
    </>
  )
}

export default MyGoals
