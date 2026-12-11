import { CloseOutlined, FileOutlined, InboxOutlined, SwapOutlined } from "@ant-design/icons"
import { Button, Space, Tooltip, Typography, Upload } from "antd"
import type { UploadFile } from "antd/es/upload/interface"
import type { ReactNode } from "react"

import { MAX_FILE_SIZE_BYTES } from "../../types/constants.ts"
import { formatFileSize } from "../../utils/format-value.util.ts"
import "./styles.css"

const { Text } = Typography

interface FileUploadProps {
  fileList: UploadFile[]
  onChange: (list: UploadFile[]) => void
  onError?: (message: string) => void
  disabled?: boolean
  hasError?: boolean
  maxSizeBytes?: number
  accept?: string
  title?: ReactNode
  caption?: ReactNode
  icon?: ReactNode
  preview?: ReactNode
  allowRemove?: boolean
  className?: string
}

const matchesAccept = (file: File, accept: string): boolean =>
  accept
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
    .some((entry) => {
      if (entry.startsWith(".")) return file.name.toLowerCase().endsWith(entry)
      if (entry.endsWith("/*")) return file.type.toLowerCase().startsWith(entry.slice(0, -1))
      return file.type.toLowerCase() === entry
    })

const FileUpload = ({
  fileList,
  onChange,
  onError,
  disabled,
  hasError,
  maxSizeBytes = MAX_FILE_SIZE_BYTES,
  accept,
  title,
  caption,
  icon,
  preview,
  allowRemove,
  className,
}: FileUploadProps) => {
  const file = fileList[0]
  const canRemove = allowRemove ?? Boolean(file?.originFileObj)
  const maxSizeLabel = `${Math.round(maxSizeBytes / (1024 * 1024))} MB`

  const beforeUpload = (candidate: File) => {
    if (accept && !matchesAccept(candidate, accept)) {
      onError?.(`Unsupported file type. Allowed: ${accept.split(",").join(", ")}.`)
      return Upload.LIST_IGNORE
    }
    if (candidate.size > maxSizeBytes) {
      onError?.(`File is too large. Max size is ${maxSizeLabel}.`)
      return Upload.LIST_IGNORE
    }
    return false
  }

  const sizeLabel = typeof file?.size === "number" ? formatFileSize(file.size) : ""
  const typeLabel = file ? file.type || ((file.originFileObj as File | undefined)?.type ?? "") : ""
  const meta = [sizeLabel, typeLabel].filter(Boolean).join(" · ")

  return (
    <Upload.Dragger
      multiple={false}
      maxCount={1}
      fileList={[]}
      accept={accept}
      beforeUpload={beforeUpload}
      showUploadList={false}
      onChange={({ fileList: newList }) => onChange(newList.slice(-1))}
      disabled={disabled}
      className={[
        "file-upload-dragger",
        file ? "file-upload-dragger-filled" : "",
        hasError ? "file-upload-dragger-error" : "",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {file ? (
        <div className="file-upload-selected">
          {preview ?? <FileOutlined className="file-upload-icon" />}
          <div className="file-upload-info">
            <Text strong ellipsis={{ tooltip: file.name }} className="file-upload-name">
              {file.name}
            </Text>
            {meta && (
              <Text type="secondary" className="file-upload-meta">
                {meta}
              </Text>
            )}
          </div>
          <Space size="small">
            <Tooltip title="Click or drop a file to replace">
              <Button icon={<SwapOutlined />} size="small" disabled={disabled}>
                Replace
              </Button>
            </Tooltip>
            {canRemove && (
              <Tooltip title="Remove file">
                <Button
                  icon={<CloseOutlined />}
                  size="small"
                  danger
                  disabled={disabled}
                  aria-label="Remove file"
                  onClick={(event) => {
                    event.stopPropagation()
                    onChange([])
                  }}
                />
              </Tooltip>
            )}
          </Space>
        </div>
      ) : (
        <>
          <p className="ant-upload-drag-icon">{icon ?? <InboxOutlined />}</p>
          <p className="ant-upload-text">{title ?? "Click or drag a file to select"}</p>
          <p className="ant-upload-hint">{caption ?? `Any file type, up to ${maxSizeLabel}`}</p>
        </>
      )}
    </Upload.Dragger>
  )
}

export default FileUpload
