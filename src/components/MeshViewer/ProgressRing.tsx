import type React from "react"
import { RING_PATH_LENGTH, RING_RADIUS } from "./constants.ts"

const ProgressRing: React.FC<{ percent: number }> = ({ percent }) => (
  <div className="mesh-viewer-ring-wrap">
    <svg className="mesh-viewer-ring" viewBox="0 0 80 80" aria-hidden="true">
      <circle className="mesh-viewer-ring-track" cx="40" cy="40" r={RING_RADIUS} />
      <circle
        className="mesh-viewer-ring-fill"
        cx="40"
        cy="40"
        r={RING_RADIUS}
        strokeDasharray={RING_PATH_LENGTH}
        strokeDashoffset={RING_PATH_LENGTH * (1 - percent / 100)}
      />
    </svg>
    <div className="mesh-viewer-ring-label">{percent}%</div>
  </div>
)

export default ProgressRing
