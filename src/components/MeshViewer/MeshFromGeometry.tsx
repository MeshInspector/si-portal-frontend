import { useLoader } from "@react-three/fiber"
import type React from "react"
import { useEffect, useMemo } from "react"
import type { BufferGeometry } from "three"
import { BackSide, FrontSide, Vector3 } from "three"
import { mergeVertices } from "three-stdlib"

import {
  exteriorColor,
  interiorColor,
  LOADERS,
  type MeshFormat,
  MODEL_METALNESS,
  MODEL_ROUGHNESS,
  SHADOW_LIGHT_POSITION_OFFSETS,
} from "./constants.ts"
import ShadowLight from "./ShadowLight.tsx"

interface MeshFromGeometryProps {
  url: string
  format: MeshFormat
  onProgress: (event: ProgressEvent) => void
  onLoaded: () => void
}

const MeshFromGeometry: React.FC<MeshFromGeometryProps> = ({ url, format, onProgress, onLoaded }) => {
  const Loader = LOADERS[format]
  const raw = useLoader(Loader, url, undefined, onProgress) as BufferGeometry

  // Smooth shading
  const geometry = useMemo(() => {
    const positioned = raw.clone()
    positioned.deleteAttribute("normal")
    const merged = mergeVertices(positioned)
    positioned.dispose()
    merged.computeVertexNormals()
    merged.computeBoundingSphere()
    return merged
  }, [raw])

  useEffect(() => () => geometry.dispose(), [geometry])

  useEffect(() => {
    onLoaded()
  }, [onLoaded])
  const hasVertexColors = !!geometry.attributes.color
  const sphere = geometry.boundingSphere
  const center = sphere ? sphere.center : new Vector3()
  const radius = sphere && sphere.radius > 0 ? sphere.radius : 1

  return (
    <>
      {SHADOW_LIGHT_POSITION_OFFSETS.map((offset) => (
        <ShadowLight key={offset.join(",")} offset={offset} radius={radius} />
      ))}

      <group position={[-center.x, -center.y, -center.z]}>
        {/* Exterior — glossy with highlights and volume */}
        <mesh geometry={geometry} castShadow receiveShadow>
          <meshStandardMaterial
            color={exteriorColor}
            roughness={MODEL_ROUGHNESS}
            metalness={MODEL_METALNESS}
            vertexColors={hasVertexColors}
            side={FrontSide}
          />
        </mesh>
        {/* Interior — fully matte, no specular highlights */}
        <mesh geometry={geometry} castShadow receiveShadow>
          <meshStandardMaterial
            color={interiorColor}
            roughness={1}
            metalness={0}
            vertexColors={hasVertexColors}
            side={BackSide}
          />
        </mesh>
      </group>
    </>
  )
}

export default MeshFromGeometry
