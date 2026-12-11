import { CloudUploadOutlined } from "@ant-design/icons"
import { useEffect, useRef, useState } from "react"

import "./styles.css"

interface FullscreenDragOverlayProps {
  disabled?: boolean
  onDrop: (files: File[]) => void
  title?: string
  hint?: string
}

const hasFilesPayload = (event: DragEvent) => Array.from(event.dataTransfer?.types ?? []).includes("Files")

const FullscreenDragOverlay = ({
  disabled,
  onDrop,
  title = "Drop files to attach",
  hint = "Release to add them",
}: FullscreenDragOverlayProps) => {
  const [isDragging, setIsDragging] = useState(false)
  const counterRef = useRef(0)

  useEffect(() => {
    if (disabled) {
      counterRef.current = 0
      setIsDragging(false)
      return
    }

    const handleEnter = (event: DragEvent) => {
      if (!hasFilesPayload(event)) return
      counterRef.current += 1
      setIsDragging(true)
    }

    const handleOver = (event: DragEvent) => {
      if (!hasFilesPayload(event)) return
      event.preventDefault()
    }

    const handleLeave = (event: DragEvent) => {
      if (!hasFilesPayload(event)) return
      counterRef.current = Math.max(0, counterRef.current - 1)
      if (counterRef.current === 0) setIsDragging(false)
    }

    const handleDrop = (event: DragEvent) => {
      if (!hasFilesPayload(event)) return
      event.preventDefault()
      counterRef.current = 0
      setIsDragging(false)
      const files = event.dataTransfer?.files
      if (files && files.length > 0) {
        onDrop(Array.from(files))
      }
    }

    window.addEventListener("dragenter", handleEnter)
    window.addEventListener("dragover", handleOver)
    window.addEventListener("dragleave", handleLeave)
    window.addEventListener("drop", handleDrop)

    return () => {
      window.removeEventListener("dragenter", handleEnter)
      window.removeEventListener("dragover", handleOver)
      window.removeEventListener("dragleave", handleLeave)
      window.removeEventListener("drop", handleDrop)
    }
  }, [disabled, onDrop])

  if (!isDragging) return null

  return (
    <div className="fullscreen-drag-overlay" role="presentation" aria-live="polite">
      <div className="fullscreen-drag-overlay__inner">
        <CloudUploadOutlined className="fullscreen-drag-overlay__icon" />
        <div className="fullscreen-drag-overlay__title">{title}</div>
        <div className="fullscreen-drag-overlay__hint">{hint}</div>
      </div>
    </div>
  )
}

export default FullscreenDragOverlay
