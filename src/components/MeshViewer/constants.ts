import { PLYLoader, STLLoader } from "three-stdlib"

export const MESH_VIEWER_HEIGHT = 600

export type MeshFormat = "stl" | "ply"

export const LOADERS = {
  stl: STLLoader,
  ply: PLYLoader,
} as const

export const exteriorColor = "#ffffff"
export const interiorColor = "#afafaf"

export const RING_RADIUS = 34
export const RING_PATH_LENGTH = 2 * Math.PI * RING_RADIUS

export const CAMERA_INITIAL_POSITION: [number, number, number] = [0, 0, 100]

export const SHADOW_LIGHT_INTENSITY = 0.3
export const SHADOW_MAP_SIZE = [512, 512]

export const MODEL_METALNESS = 0
export const MODEL_ROUGHNESS = 0.35

export const SHADOW_LIGHT_POSITION_OFFSETS: readonly (readonly [number, number, number])[] = [
  [-2.6, 1.5, 2.5], // upper front-left
  [2.6, 1.5, 2.5], // upper front-right
  [-2.6, 1.5, -2.5], // upper rear-left
  [2.6, 1.5, -2.5], // upper rear-right
  [0, -1.5, -2], // lower rear-center
  [1.73, -1.5, 0.5], // lower front-right
  [-1.73, -1.5, 0.5], // lower front-left
]
