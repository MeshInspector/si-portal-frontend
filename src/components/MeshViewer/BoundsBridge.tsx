import { useBounds } from "@react-three/drei"
import { useThree } from "@react-three/fiber"
import type React from "react"
import type { Vector3 } from "three"

import { CAMERA_INITIAL_POSITION } from "./constants.ts"

export interface BoundsRefShape {
  refresh: () => void
}

interface BoundsBridgeProps {
  apiRef: React.RefObject<BoundsRefShape | null>
  children: React.ReactNode
}

// Allows control camera programmatically
const BoundsBridge: React.FC<BoundsBridgeProps> = ({ apiRef, children }) => {
  const bounds = useBounds()
  const camera = useThree((state) => state.camera)
  const controls = useThree((state) => state.controls) as {
    target?: Vector3
    update?: () => void
  } | null

  apiRef.current = {
    refresh: () => {
      if (controls?.target) {
        controls.target.set(0, 0, 0)
        camera.position.set(...CAMERA_INITIAL_POSITION)
        camera.up.set(0, 1, 0)
        controls.update?.()
      }
      bounds.refresh().clip().fit()
    },
  }
  return <>{children}</>
}

export default BoundsBridge
