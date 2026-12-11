import { Bounds, Environment, OrbitControls } from "@react-three/drei"
import { Canvas, useLoader } from "@react-three/fiber"
import { Alert, Button } from "antd"
import type React from "react"
import { Suspense, useCallback, useEffect, useRef, useState } from "react"
import { isWebGLAvailable } from "three-stdlib"

import "./styles.css"
import { useTheme } from "../../contexts/ThemeContext.tsx"
import BoundsBridge, { type BoundsRefShape } from "./BoundsBridge.tsx"
import { CAMERA_INITIAL_POSITION, LOADERS, MESH_VIEWER_HEIGHT, type MeshFormat } from "./constants.ts"
import MeshErrorBoundary from "./MeshErrorBoundary.tsx"
import MeshFromGeometry from "./MeshFromGeometry.tsx"
import ProgressRing from "./ProgressRing.tsx"

interface MeshViewerProps {
  url: string
  format: MeshFormat
  height?: number
}

const MeshViewer: React.FC<MeshViewerProps> = ({ url, format, height = MESH_VIEWER_HEIGHT }) => {
  const { theme } = useTheme()
  const [retryKey, setRetryKey] = useState(0)
  const [progress, setProgress] = useState(0)
  const [isModelLoading, setIsModelLoading] = useState(true)
  const boundsApi = useRef<BoundsRefShape | null>(null)

  const handleReset = useCallback(() => {
    boundsApi.current?.refresh()
  }, [])

  const handleRetry = useCallback(() => {
    useLoader.clear(LOADERS[format], url)
    setRetryKey((k) => k + 1)
  }, [format, url])

  const handleProgress = useCallback((event: ProgressEvent) => {
    if (event.total > 0) {
      setProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)))
    }
  }, [])

  const handleLoaded = useCallback(() => {
    setIsModelLoading(false)
  }, [])

  // biome-ignore lint/correctness/useExhaustiveDependencies: must re-run on url/retryKey change to reset loading state
  useEffect(() => {
    setProgress(0)
    setIsModelLoading(true)
  }, [url, retryKey])

  if (!isWebGLAvailable()) {
    return (
      <div className="mesh-viewer-root mesh-viewer-webgl-fallback" style={{ height }}>
        <Alert
          type="error"
          showIcon
          title="WebGL is not supported"
          description="Your browser does not support WebGL. Please use a modern browser to view 3D models."
        />
      </div>
    )
  }

  return (
    <div className="mesh-viewer-root" style={{ height }}>
      <MeshErrorBoundary onRetry={handleRetry} resetKey={retryKey}>
        <Canvas
          shadows="percentage"
          key={retryKey}
          className="mesh-viewer-canvas"
          orthographic={true}
          camera={{ zoom: 1, position: CAMERA_INITIAL_POSITION }}
        >
          <ambientLight intensity={0.15} />
          <hemisphereLight args={["#ffffff", "#d8dde6", 0.15]} />
          <Suspense fallback={null}>
            <Environment preset={theme === "dark" ? "night" : "park"} environmentIntensity={0.3} />
            <Bounds fit clip observe margin={1.2}>
              <BoundsBridge apiRef={boundsApi}>
                <MeshFromGeometry url={url} format={format} onProgress={handleProgress} onLoaded={handleLoaded} />
              </BoundsBridge>
            </Bounds>
          </Suspense>
          <OrbitControls makeDefault rotateSpeed={0.4} />
        </Canvas>
      </MeshErrorBoundary>
      <div className="mesh-viewer-controls">
        <Button size="small" onClick={handleReset}>
          Reset Camera
        </Button>
      </div>
      {isModelLoading && (
        <div className="mesh-viewer-loading">
          <ProgressRing percent={progress} />
        </div>
      )}
    </div>
  )
}

export default MeshViewer
