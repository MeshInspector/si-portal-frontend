import { CheckOutlined, CopyOutlined } from "@ant-design/icons"
import { App as AntApp, Button, Tooltip } from "antd"
import { useState } from "react"

import "./styles.css"
import { copyToClipboard } from "../../utils/clipboard.util.ts"

type CodeBlockProps = {
  language: string
  code: string
}

const CodeBlock = ({ language, code }: CodeBlockProps) => {
  const [copied, setCopied] = useState(false)
  const { message } = AntApp.useApp()

  const handleCopy = async () => {
    const success = await copyToClipboard(code)

    if (!success) {
      message.error("Failed to copy to clipboard")
      return
    }

    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    message.success("Copied to clipboard")
  }

  return (
    <div className="code-block">
      <div className="code-block-header">
        <span className="code-block-language">{language}</span>
        <Tooltip title="Copy snippet">
          <Button
            type="text"
            size="small"
            aria-label="Copy snippet"
            className={copied ? "code-block-copied" : undefined}
            icon={copied ? <CheckOutlined /> : <CopyOutlined />}
            onClick={handleCopy}
          />
        </Tooltip>
      </div>
      <pre className="code-block-body">{code}</pre>
    </div>
  )
}

export default CodeBlock
