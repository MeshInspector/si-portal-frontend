import {
  CheckCircleFilled,
  CloseOutlined,
  FileImageOutlined,
  FileOutlined,
  FilePdfOutlined,
  FileTextOutlined,
  FileZipOutlined,
  LoadingOutlined,
} from "@ant-design/icons"
import { Popconfirm } from "antd"
import type { UploadFile } from "antd/es/upload/interface"
import cn from "classnames"
import { type CSSProperties, type ReactNode, useEffect, useState } from "react"

import { formatFileSize } from "../../utils/format-value.util.ts"

interface FileListProps {
  files: UploadFile[]
  progressMap: Record<string, number>
  cancelledSet: Set<string>
  onCancel: (file: UploadFile) => void
  onRemove: (file: UploadFile) => void
  disabled?: boolean
  cancelConfirmProgress?: number
  cancelConfirmSizeBytes?: number
}

const pickFileIcon = (file: UploadFile): ReactNode => {
  const type = file.type ?? (file.originFileObj as File | undefined)?.type ?? ""
  const name = file.name?.toLowerCase() ?? ""
  if (type.startsWith("image/")) return <FileImageOutlined />
  if (type === "application/pdf" || name.endsWith(".pdf")) return <FilePdfOutlined />
  if (type.startsWith("text/") || name.endsWith(".txt") || name.endsWith(".log") || name.endsWith(".json")) {
    return <FileTextOutlined />
  }
  if (name.endsWith(".zip") || name.endsWith(".rar") || name.endsWith(".7z")) return <FileZipOutlined />
  return <FileOutlined />
}

interface FileRowProps {
  file: UploadFile
  percent: number | undefined
  isCancelled: boolean
  onCancel: (file: UploadFile) => void
  onRemove: (file: UploadFile) => void
  disabled?: boolean
  cancelConfirmProgress: number
  cancelConfirmSizeBytes: number
}

const FileRow = ({
  file,
  percent,
  isCancelled,
  onCancel,
  onRemove,
  disabled,
  cancelConfirmProgress,
  cancelConfirmSizeBytes,
}: FileRowProps) => {
  const [thumb, setThumb] = useState<string | null>(null)
  const isImage = (file.type ?? (file.originFileObj as File | undefined)?.type ?? "").startsWith("image/")

  useEffect(() => {
    if (!isImage) return
    const origin = file.originFileObj as File | undefined
    if (!origin) return
    const url = URL.createObjectURL(origin)
    setThumb(url)
    return () => URL.revokeObjectURL(url)
  }, [isImage, file.originFileObj])

  const isUploading = !isCancelled && percent !== undefined && percent < 100
  const isDone = !isCancelled && percent === 100
  const size = typeof file.size === "number" ? formatFileSize(file.size) : ""

  const needsConfirm =
    isUploading && ((percent ?? 0) >= cancelConfirmProgress || (file.size ?? 0) >= cancelConfirmSizeBytes)

  const buttonLabel = isUploading ? `Cancel upload of ${file.name}` : `Remove ${file.name}`
  const buttonTitle = isUploading ? "Cancel upload" : "Remove"
  const showButton = isUploading || (!disabled && !isDone)

  const handleClick = () => {
    if (isUploading) {
      onCancel(file)
    } else {
      onRemove(file)
    }
  }

  const renderCancelButton = () => {
    if (!showButton) return null
    const button = (
      <button
        type="button"
        className={cn("file-row__remove", { "file-row__remove--danger": isUploading })}
        onClick={needsConfirm ? undefined : handleClick}
        aria-label={buttonLabel}
        title={buttonTitle}
      >
        <CloseOutlined />
      </button>
    )
    if (needsConfirm) {
      return (
        <Popconfirm
          title="Cancel upload?"
          description="Progress will be lost."
          okText="Cancel upload"
          okType="danger"
          cancelText="Keep"
          onConfirm={() => onCancel(file)}
          placement="left"
        >
          {button}
        </Popconfirm>
      )
    }
    return button
  }

  return (
    <div
      className={cn("file-row", {
        "file-row--uploading": isUploading,
        "file-row--done": isDone,
        "file-row--cancelled": isCancelled,
      })}
      style={{ "--progress": `${isCancelled ? 0 : (percent ?? 0)}%` } as CSSProperties}
      aria-busy={isUploading}
    >
      <div className="file-row__icon">
        {thumb && !isCancelled ? <img src={thumb} alt="" className="file-row__thumb" /> : pickFileIcon(file)}
      </div>
      <div className="file-row__meta">
        <div className="file-row__name" title={file.name}>
          {file.name}
        </div>
        <div className="file-row__sub">
          {size && <span className="file-row__size">{size}</span>}
          {isCancelled && <span className="file-row__badge file-row__badge--cancelled">Cancelled</span>}
        </div>
      </div>
      <div className="file-row__status">
        {isUploading && <LoadingOutlined spin />}
        {isDone && <CheckCircleFilled className="file-row__check" />}
      </div>
      {renderCancelButton()}
    </div>
  )
}

const FileList = ({
  files,
  progressMap,
  cancelledSet,
  onCancel,
  onRemove,
  disabled,
  cancelConfirmProgress = 30,
  cancelConfirmSizeBytes = 10 * 1024 * 1024,
}: FileListProps) => {
  if (files.length === 0) return null

  return (
    <ul className="file-list">
      {files.map((file) => (
        <li key={file.uid} className="file-list__item">
          <FileRow
            file={file}
            percent={progressMap[file.name]}
            isCancelled={cancelledSet.has(file.uid)}
            onCancel={onCancel}
            onRemove={onRemove}
            disabled={disabled}
            cancelConfirmProgress={cancelConfirmProgress}
            cancelConfirmSizeBytes={cancelConfirmSizeBytes}
          />
        </li>
      ))}
    </ul>
  )
}

export default FileList
