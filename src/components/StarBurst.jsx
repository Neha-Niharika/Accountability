// A short burst of stars to celebrate claiming a reward. Decoration only.
const STARS = 16

function StarBurst() {
  return (
    <div className="star-burst" aria-hidden="true">
      {Array.from({ length: STARS }, (_, index) => {
        const angle = (index / STARS) * 2 * Math.PI
        // Alternate near and far so it doesn't look like a plain circle.
        const distance = index % 2 ? 90 : 150
        const style = {
          '--x': `${Math.round(Math.cos(angle) * distance)}px`,
          '--y': `${Math.round(Math.sin(angle) * distance)}px`,
        }
        return (
          <span key={index} style={style}>
            ★
          </span>
        )
      })}
    </div>
  )
}

export default StarBurst
