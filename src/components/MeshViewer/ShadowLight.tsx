import type React from "react"

import { SHADOW_LIGHT_INTENSITY, SHADOW_MAP_SIZE } from "./constants.ts"

interface ShadowLightProps {
  offset: readonly [number, number, number]
  radius: number
}

const ShadowLight: React.FC<ShadowLightProps> = ({ offset, radius }) => (
  <directionalLight
    castShadow
    position={[offset[0] * radius, offset[1] * radius, offset[2] * radius]}
    intensity={SHADOW_LIGHT_INTENSITY}
    shadow-mapSize={SHADOW_MAP_SIZE}
    shadow-bias={-0.0002}
    shadow-normalBias={radius * 0.01}
    shadow-camera-near={radius * 0.05}
    shadow-camera-far={radius * 8}
    shadow-camera-left={-radius * 1.6}
    shadow-camera-right={radius * 1.6}
    shadow-camera-top={radius * 1.6}
    shadow-camera-bottom={-radius * 1.6}
  />
)

export default ShadowLight
