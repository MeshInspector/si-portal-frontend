import type { ButtonProps } from "antd"
import { Button } from "antd"
import cn from "classnames"
import type { MouseEvent, ReactNode } from "react"
import { useState } from "react"

import "./styles.css"
import { triggerFileDownload } from "../../utils/download.util.ts"

interface DownloadButtonProps extends Omit<ButtonProps, "onClick" | "loading" | "href"> {
  url: string
  filename: string
  children?: ReactNode
}

const DownloadButton = ({
  url,
  filename,
  children = "Download",
  type = "link",
  size = "small",
  className,
  ...buttonProps
}: DownloadButtonProps) => {
  const [loading, setLoading] = useState(false)

  const handleClick = async (e: MouseEvent<HTMLElement>) => {
    e.stopPropagation()
    setLoading(true)
    try {
      await triggerFileDownload(url, filename)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button
      type={type}
      size={size}
      className={cn({ "download-button-link": type === "link" }, className)}
      {...buttonProps}
      loading={loading}
      onClick={handleClick}
    >
      {children}
    </Button>
  )
}

export default DownloadButton
