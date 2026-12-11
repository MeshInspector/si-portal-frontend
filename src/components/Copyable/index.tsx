import { CheckOutlined, CopyOutlined } from "@ant-design/icons"
import { App as AntApp, Button, Typography } from "antd"
import type React from "react"
import { type MouseEvent, useState } from "react"

import "./styles.css"
import { copyToClipboard } from "../../utils/clipboard.util.ts"

const { Text } = Typography

interface CopyableProps {
  value: string | null | undefined
  children?: React.ReactNode
}

const Copyable: React.FC<CopyableProps> = ({ value, children }) => {
  const [showCheck, setShowCheck] = useState(false)
  const { message } = AntApp.useApp()

  const handleCopy = async (event: MouseEvent<HTMLButtonElement>) => {
    if (!value) return
    event.stopPropagation()

    const success = await copyToClipboard(value)

    if (success) {
      setShowCheck(true)
      setTimeout(() => setShowCheck(false), 2000)
      message.success("Copied to clipboard")
    } else {
      message.error("Failed to copy to clipboard")
    }
  }

  const displayValue = children ?? value ?? "-"
  const isCopyable = !!value?.trim() && value !== "-"

  if (!isCopyable) {
    return <Text className="copyable-text copyable-empty">{displayValue}</Text>
  }

  return (
    <span className="copyable-root">
      <Text className="copyable-text">{displayValue}</Text>
      <Button
        type="text"
        size="small"
        className={`copyable-icon-btn${showCheck ? " copyable-icon-btn--check" : ""}`}
        onClick={handleCopy}
        title="Click to copy"
        aria-label="Copy to clipboard"
        icon={showCheck ? <CheckOutlined /> : <CopyOutlined />}
      />
    </span>
  )
}

export default Copyable
