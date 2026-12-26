// Grey blocks where the content will be, so the page doesn't look broken or
// jump around while it loads.
function Skeleton({ label }) {
  return (
    <div className="skeleton" role="status">
      <span className="visually-hidden">{label}</span>
      <span className="skeleton-block skeleton-tall" />
      <span className="skeleton-block" />
      <span className="skeleton-block" />
    </div>
  )
}

export default Skeleton
