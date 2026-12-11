import { Button, Empty } from "antd"
import { Component, type ErrorInfo, type ReactNode } from "react"

interface MeshErrorBoundaryProps {
  children: ReactNode
  onRetry: () => void
  resetKey: number
}

interface MeshErrorBoundaryState {
  hasError: boolean
}

class MeshErrorBoundary extends Component<MeshErrorBoundaryProps, MeshErrorBoundaryState> {
  state: MeshErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): MeshErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("MeshViewer failed to render:", error, info)
  }

  componentDidUpdate(prevProps: MeshErrorBoundaryProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false })
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mesh-viewer-error">
          <Empty description="Failed to load model">
            <Button size="small" onClick={this.props.onRetry}>
              Retry
            </Button>
          </Empty>
        </div>
      )
    }
    return this.props.children
  }
}

export default MeshErrorBoundary
