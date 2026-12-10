import { getBeltStyle } from '../data/belts.js'

function BeltBadge({ belt = '' }) {
  const style = getBeltStyle(belt)
  return (
    <span className="belt-badge">
      {style && <span className="belt-swatch" style={style} aria-hidden="true" />}
      <span>{belt || 'Not set'}</span>
    </span>
  )
}

export default BeltBadge
