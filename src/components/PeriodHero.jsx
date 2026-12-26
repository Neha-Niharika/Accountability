// Summary card for the Week and Month views: done vs due, goal count and %.
// Kept short so the goals below it are on the first screen.
// `heading` says whose numbers these are on a group page. Pass `streak`
// ({ current, best }) to add a streak row.

function daysLabel(count) {
  return `${count} day${count === 1 ? '' : 's'}`
}

function Stat({ label, value }) {
  return (
    <div className="bento">
      <p className="bento-value">{value}</p>
      <p className="label">{label}</p>
    </div>
  )
}

function PeriodHero({ label, heading, done, due, goalCount, percent, streak }) {
  return (
    <section className="hero-card period-hero" aria-label={`${label} summary`}>
      {heading && <h2>{heading}</h2>}

      <div className="bento-grid">
        <Stat label="Done" value={done} />
        <Stat label="Open" value={due - done} />
        <Stat label="Goals" value={goalCount} />
        <Stat label="Complete" value={`${percent}%`} />
      </div>

      <div
        className="progress-bar"
        role="progressbar"
        aria-label={`${label} completion`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div className="progress-bar-fill" style={{ width: `${percent}%` }} />
      </div>

      {streak && (
        <p className="period-hero-note">
          Streak {daysLabel(streak.current)} · best {daysLabel(streak.best)}
        </p>
      )}
      <p className="period-hero-note">
        {due === 0 ? 'Nothing was due in this period yet.' : `${done} of ${due} check-ins done, up to today.`}
      </p>
    </section>
  )
}

export default PeriodHero
