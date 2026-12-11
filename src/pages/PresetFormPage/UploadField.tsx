import { App as AntApp, Button, Tag } from "antd"
import type { UploadFile } from "antd/es/upload/interface"
import { useEffect, useState } from "react"

import FileUpload from "../../components/FileUpload"
import type { PresetUpload } from "../../utils/customization.util.ts"
import AttachmentsGlyph from "./AttachmentsGlyph.tsx"
import UploadGlyph from "./UploadGlyph.tsx"

const useObjectUrl = (file?: File) => {
  const [url, setUrl] = useState<string>()

  useEffect(() => {
    if (!file) {
      setUrl(undefined)
      return
    }
    const next = URL.createObjectURL(file)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [file])

  return url
}

interface UploadFieldProps {
  upload: PresetUpload
  saved: UploadFile[]
  value: UploadFile[]
  restoredFrom?: string
  carriedFrom?: string
  onCopy?: () => void
  onChange: (list: UploadFile[]) => void
  onError: (message: string) => void
  disabled?: boolean
}

const UploadField = ({
  upload,
  saved,
  value,
  restoredFrom,
  carriedFrom,
  onCopy,
  onChange,
  onError,
  disabled,
}: UploadFieldProps) => {
  const { modal } = AntApp.useApp()
  const { label, accept, caption, mimeType } = upload
  const isPicture = mimeType.startsWith("image/")
  const chosenUrl = useObjectUrl(value[0]?.originFileObj as File | undefined)
  const previewUrl = isPicture ? (chosenUrl ?? value[0]?.url) : undefined

  const handleChange = (list: UploadFile[]) => {
    if (list.length > 0 || saved.length === 0) {
      onChange(list)
      return
    }
    modal.confirm({
      title: `Remove ${label.toLowerCase()}`,
      content: `Saving the preset will delete the ${label.toLowerCase()} for every app it targets. Are you sure?`,
      okText: "Yes",
      okButtonProps: { danger: true },
      cancelText: "No",
      onOk: () => onChange([]),
    })
  }

  return (
    <>
      <div className="preset-section-header">
        <div className="preset-section-label">
          {label}
          {restoredFrom && <Tag variant="filled">from {restoredFrom}</Tag>}
        </div>
        {carriedFrom && onCopy && (
          <Button type="link" size="small" className="preset-section-action" disabled={disabled} onClick={onCopy}>
            Copy from {carriedFrom}
          </Button>
        )}
      </div>
      <FileUpload
        fileList={value}
        onChange={handleChange}
        allowRemove
        disabled={disabled}
        preview={previewUrl && <img src={previewUrl} alt="" className="preset-logo-preview" />}
        onError={onError}
        accept={accept}
        className="preset-upload-card"
        icon={isPicture ? <UploadGlyph /> : <AttachmentsGlyph />}
        title={`Upload ${label.toLowerCase()}`}
        caption={caption}
      />
    </>
  )
}

export default UploadField
