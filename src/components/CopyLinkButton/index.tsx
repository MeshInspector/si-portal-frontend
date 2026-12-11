import { LinkOutlined } from "@ant-design/icons"
import { App as AntApp, Button, type ButtonProps, Tooltip } from "antd"
import type React from "react"

interface CopyLinkButtonProps {
  type?: ButtonProps["type"]
  size?: ButtonProps["size"]
  url?: string
  title?: string
  successMessage?: string
}

const CopyLinkButton: React.FC<CopyLinkButtonProps> = ({
  type,
  size,
  url,
  title = "Copy link to clipboard",
  successMessage = "Link copied to clipboard",
}) => {
  const { message } = AntApp.useApp()

  const handleCopyLink = async () => {
    const linkToCopy = url ?? window.location.href
    try {
      await navigator.clipboard.writeText(linkToCopy)
      await message.success(successMessage)
    } catch {
      await message.error("Failed to copy link")
    }
  }

  return (
    <Tooltip title={title}>
      <Button type={type} size={size} icon={<LinkOutlined />} onClick={handleCopyLink} aria-label={title} />
    </Tooltip>
  )
}

export default CopyLinkButton
