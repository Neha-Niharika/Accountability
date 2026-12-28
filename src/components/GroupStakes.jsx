// The group's shared deal: this week's progress for every member (one bar
// each, with the pass mark), what the week is heading for, and past weeks to
// mark claimed or done. Uses the check-ins the group page already loaded.
// `children` is the owner's edit form.
import { claimId } from '../services/stakesService'
import { GROUP_PERCENT_NEEDED } from '../utils/constants'
import { addDays, formatDateKey, parseDateKey, toDateKey } from '../utils/dates'
import { isJudged, pastWeeks, WEEKLY_DEAL_FROM, weekResult, weekStartOf } from '../utils/groupDeal'
import { CheckIcon } from './Icons'

function namesOf(rows, myUid) {
  return rows.map((row) => (row.id === myUid ? 'You' : row.name)).join(', ')
}

// What the week so far is heading for.
function verdictText(stakes, result, myUid) {
  const { won, short } = result
  if (won) {
    return stakes.reward
      ? `🎉 Everyone reached ${stakes.need}%. All of you get “${stakes.reward}”.`
      : `🎉 Everyone reached ${stakes.need}%. No punishment this week.`
  }
  const who = `⚠ Still to reach ${stakes.need}%: ${namesOf(short, myUid)}.`
  return stakes.punishment
    ? `${who} If the week ends like this, everyone does “${stakes.punishment}”.`
    : `${who} If the week ends like this, nobody gets “${stakes.reward}”.`
}

function GroupStakes({ goals, members, checkins, stakes, claims, myUid, todayKey, busyId, onToggle, children }) {
  const need = stakes?.need ?? GROUP_PERCENT_NEEDED
  const monday = weekStartOf(todayKey)
  const sunday = toDateKey(addDays(parseDateKey(monday), 6))
  const result = weekResult(goals, members, checkins, monday, need, todayKey)
  const claimsById = new Map(claims.map((claim) => [claim.id, claim]))
  const past = pastWeeks(goals, members, checkins, stakes && { ...stakes, need }, todayKey)

  return (
    <section className="card stakes-panel" aria-label="Group reward and punishment">
      <h2>Everyone or no one</h2>
      <p className="muted">
        Each week, if every member does at least {need}% of the group’s check-ins, all of you get the reward. If anyone
        falls short, all of you get the punishment.
      </p>

      {!stakes && <p className="muted">No reward or punishment set yet. The group owner can set them.</p>}

      {/* Nothing can be earned or owed in a practice week, so it gets no warning. */}
      {stakes && result.rows.length > 0 && !isJudged(stakes, sunday) && (
        <p className="deal-verdict deal-practice">
          Practice week: no reward and no punishment yet. The deal counts from {formatDateKey(WEEKLY_DEAL_FROM)}.
        </p>
      )}
      {stakes && result.rows.length > 0 && isJudged(stakes, sunday) && (
        <p className={`deal-verdict ${result.won ? 'deal-win' : 'deal-risk'}`}>
          {verdictText({ ...stakes, need }, result, myUid)}
        </p>
      )}

      <h3>This week · ends {formatDateKey(sunday)}</h3>
      {result.rows.length === 0 ? (
        <p className="muted">No group goals run this week.</p>
      ) : (
        <ul className="stakes-members">
          {result.rows.map((row) => (
            <li key={row.id} className="deal-member">
              <span className="deal-member-name">
                <strong>{row.id === myUid ? 'You' : row.name}</strong>
                <span>{row.percent}%</span>
              </span>
              <span className="deal-bar" role="progressbar" aria-label={`${row.name}: ${row.percent}% of ${need}% needed`} aria-valuenow={row.percent} aria-valuemin={0} aria-valuemax={100}>
                <span className={row.met ? 'deal-fill deal-fill-met' : 'deal-fill'} style={{ width: `${row.percent}%` }} />
                <span className="deal-mark" style={{ left: `${need}%` }} />
              </span>
            </li>
          ))}
        </ul>
      )}

      {past.length > 0 && (
        <>
          <h3>Past weeks</h3>
          <ul className="stakes-events">
            {past.map((week) => {
              const id = claimId(week.kind, week.date, myUid)
              const claim = claimsById.get(id)
              const isReward = week.kind === 'reward'
              const label = claim?.label ?? stakes[week.kind]
              return (
                <li key={id} className={`stakes-event${claim ? ' stakes-event-done' : ''}`}>
                  <span className="stakes-event-text">
                    <span className="stakes-event-title">
                      {isReward ? 'Earned' : 'Owe'}: {label}
                    </span>
                    <span className="muted">
                      Week ending {formatDateKey(week.date)}
                      {!isReward && ` · below ${week.need}%: ${namesOf(week.short, myUid)}`}
                    </span>
                  </span>
                  <button
                    type="button"
                    className={`btn btn-small ${claim ? 'btn-secondary' : 'btn-primary'}`}
                    disabled={busyId === id}
                    aria-pressed={Boolean(claim)}
                    onClick={() => onToggle(week, label, !claim)}
                  >
                    {claim ? <CheckIcon size={14} /> : null}
                    {claim ? (isReward ? 'Claimed' : 'Done') : isReward ? 'Mark claimed' : 'Mark done'}
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}

      {children}
    </section>
  )
}

export default GroupStakes
