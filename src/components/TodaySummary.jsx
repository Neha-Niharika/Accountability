// One-line summary of today's progress. Kept small so the goal list, which is
// what people open the app for, starts near the top of a phone screen.
function TodaySummary({ done, total, message }) {
  const percent = total === 0 ? 0 : Math.round((done / total) * 100)

  return (
    <section className="today-summary" aria-label="Today’s progress">
      {total > 0 && (
        <>
          <p className="today-summary-count">
            {done === total ? 'All done for today. Great work!' : `${done} of ${total} done today`}
          </p>
          <div
            className="progress-bar"
            role="progressbar"
            aria-label="Today’s completion"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
          >
            <div className="progress-bar-fill" style={{ width: `${percent}%` }} />
          </div>
        </>
      )}
      {message && <p className="today-summary-message">{message}</p>}
    </section>
  )
}

export default TodaySummary
