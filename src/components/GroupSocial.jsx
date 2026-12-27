// On a group's Today tab: nudge or cheer your friends, what they sent you, and
// this week's leaderboard.
import { useState } from 'react'
import { useLoad } from '../hooks/useLoad'
import { CHEER_LINES, getCheers, sendCheer } from '../services/cheerService'
import { getGroupErrorMessage } from '../services/groupService'
import { GROUP_PERCENT_NEEDED } from '../utils/constants'
import { weekResult } from '../utils/groupDeal'

function GroupSocial({ groupId, goals, members, checkins, myUid, todayKey, weekStartKey }) {
  const { data: cheers, setData, error } = useLoad(`cheers|${groupId}|${todayKey}`, () => getCheers(groupId, todayKey), [])
  const [actionError, setActionError] = useState('')
  const me = members.find((member) => member.id === myUid)
  const friends = members.filter((member) => member.id !== myUid)
  const received = cheers.filter((cheer) => cheer.to === myUid)
  // The same percentages as the Rewards tab, best first. The pass mark doesn't change them.
  const ranking = weekResult(goals, members, checkins, weekStartKey, GROUP_PERCENT_NEEDED, todayKey).rows.sort(
    (a, b) => b.percent - a.percent || a.name.localeCompare(b.name),
  )

  async function send(friend, kind) {
    setActionError('')
    // A different ready-made line each day.
    const line = Number(todayKey.slice(8)) % CHEER_LINES[kind].length
    try {
      const sent = await sendCheer(groupId, { from: myUid, fromName: me.name, to: friend.id, kind, line, date: todayKey })
      setData((previous) => [...previous, sent])
    } catch (firestoreError) {
      setActionError(getGroupErrorMessage(firestoreError))
    }
  }

  return (
    <>
      {received.length + friends.length > 0 && (
      <section className="group-friends">
      {received.map((cheer) => (
        <p key={cheer.id} className="status status-info">
          <strong>{members.find((member) => member.id === cheer.from)?.name ?? cheer.fromName} {cheer.kind === 'nudge' ? 'nudged you' : 'cheered you'}:</strong> “{CHEER_LINES[cheer.kind][cheer.line]}”
        </p>
      ))}
      {(error || actionError) && <p className="status status-error">{error || actionError}</p>}

      {friends.length > 0 && (
        <>
          <h2 className="section-title">Friends</h2>
          {friends.map((friend) => {
            const done = checkins.some((checkin) => checkin.uid === friend.id && checkin.date === todayKey)
            const kind = done ? 'cheer' : 'nudge'
            const sent = cheers.find((cheer) => cheer.from === myUid && cheer.to === friend.id && cheer.kind === kind)
            return (
              <div key={friend.id} className="card list-row">
                <span>
                  <strong>{friend.name}</strong>
                  <span className="muted">{sent ? `You sent: “${CHEER_LINES[kind][sent.line]}”` : done ? 'Checked in today' : 'Not done yet'}</span>
                </span>
                <button type="button" className="btn btn-small btn-secondary" disabled={Boolean(sent)} onClick={() => send(friend, kind)}>
                  {done ? (sent ? 'Cheered' : 'Cheer') : sent ? 'Nudged' : 'Nudge'}
                </button>
              </div>
            )
          })}
        </>
      )}
      </section>
      )}

      <section className="group-ranking">
      <h2 className="section-title">This week</h2>
      <ol className="card leaderboard">
        {ranking.map((member, index) => (
          <li key={member.id}>
            <span className="step-number">{index + 1}</span>
            <span>{member.id === myUid ? 'You' : member.name}</span>
            <progress className="counter-progress" value={member.percent} max="100" aria-label={`${member.name} this week`} />
            <strong>{member.percent}%</strong>
          </li>
        ))}
      </ol>
      </section>
    </>
  )
}

export default GroupSocial
