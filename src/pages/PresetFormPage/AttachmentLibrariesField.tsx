import { CloseOutlined } from "@ant-design/icons"
import { App as AntApp, Button, Skeleton, Tag, Tooltip, Typography, Upload } from "antd"

import { MAX_FILE_SIZE_BYTES, MAX_FILE_SIZE_MB } from "../../types/constants.ts"
import { ATTACHMENT_LIBRARY, type AttachmentLibrary, DEFAULT_LIBRARY_VERSION } from "../../utils/manifest.util.ts"
import AttachmentsGlyph from "./AttachmentsGlyph.tsx"

const { Text } = Typography

interface AttachmentLibrariesFieldProps {
  libraries: AttachmentLibrary[]
  presetVersion?: string
  carriedFrom?: string
  onCopy?: () => void
  onChange: (update: (current: AttachmentLibrary[]) => AttachmentLibrary[]) => void
  onError: (message: string) => void
  disabled?: boolean
  loading?: boolean
}

const AttachmentLibrariesField = ({
  libraries,
  presetVersion,
  carriedFrom,
  onCopy,
  onChange,
  onError,
  disabled,
  loading,
}: AttachmentLibrariesFieldProps) => {
  const { modal } = AntApp.useApp()

  const accept = (file: File): boolean => {
    if (!file.name.toLowerCase().endsWith(ATTACHMENT_LIBRARY.accept)) {
      onError(`${file.name}: only ${ATTACHMENT_LIBRARY.accept} archives are accepted.`)
      return false
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      onError(`${file.name} is too large. Max size is ${MAX_FILE_SIZE_MB} MB.`)
      return false
    }
    return true
  }

  // Dropping several files calls this once per file, so each one is added onto the list as it stands
  const addFile = (file: File) => {
    if (!accept(file)) return
    onChange((current) =>
      current.some((library) => library.name === file.name)
        ? current.map((library) => (library.name === file.name ? { ...library, file } : library))
        : [...current, { name: file.name, version: DEFAULT_LIBRARY_VERSION, file }],
    )
  }

  const remove = (library: AttachmentLibrary) => {
    const drop = () => onChange((current) => current.filter((other) => other.name !== library.name))
    if (!library.source) {
      drop()
      return
    }
    modal.confirm({
      title: "Remove attachment library",
      content: `Saving the preset will delete ${library.name} from every app it targets. Are you sure?`,
      okText: "Yes",
      okButtonProps: { danger: true },
      cancelText: "No",
      onOk: drop,
    })
  }

  return (
    <>
      <div className="preset-section-header">
        <div className="preset-section-label">Attachment Libraries</div>
        {carriedFrom && onCopy && (
          <Button type="link" size="small" className="preset-section-action" disabled={disabled} onClick={onCopy}>
            Copy from {carriedFrom}
          </Button>
        )}
      </div>
      {loading ? (
        <Skeleton active title={false} paragraph={{ rows: 2 }} />
      ) : (
        libraries.length > 0 && (
          <div className="preset-libraries-list">
            {libraries.map((library) => (
              <div className="preset-library-row" key={library.name}>
                <AttachmentsGlyph />
                <div className="preset-library-text">
                  <Text strong ellipsis={{ tooltip: library.name }}>
                    {library.name}
                  </Text>
                  {library.source && library.source.version !== presetVersion && (
                    <Tag variant="filled">from {library.source.version}</Tag>
                  )}
                </div>
                <Tooltip title="Remove library">
                  <Button
                    icon={<CloseOutlined />}
                    size="small"
                    danger
                    disabled={disabled}
                    aria-label={`Remove ${library.name}`}
                    onClick={() => remove(library)}
                  />
                </Tooltip>
              </div>
            ))}
          </div>
        )
      )}
      <Upload.Dragger
        multiple
        fileList={[]}
        accept={ATTACHMENT_LIBRARY.accept}
        showUploadList={false}
        disabled={disabled}
        beforeUpload={(file) => {
          addFile(file)
          return Upload.LIST_IGNORE
        }}
        className="preset-upload-card preset-libraries-dragger"
      >
        <p className="ant-upload-drag-icon">
          <AttachmentsGlyph />
        </p>
        <p className="ant-upload-text">Upload attachment libraries</p>
        <p className="ant-upload-hint">Click or drop · one or more ZIP archives, up to {MAX_FILE_SIZE_MB} MB each</p>
      </Upload.Dragger>
    </>
  )
}

export default AttachmentLibrariesField
