import { CloseCircleFilled, DownOutlined, FilterOutlined } from "@ant-design/icons"
import { Button, Input, Popover, Space } from "antd"
import type { MouseEvent } from "react"
import { useState } from "react"

interface VersionFilterProps {
  versionMin?: string
  versionMax?: string
  onApply: (min?: string, max?: string) => void
  onClear: () => void
}

/** Either end may be left empty, which is how "up to" and "from" are expressed. */
const formatChip = (min?: string, max?: string): string => {
  if (!min && !max) return "any"
  if (min && max && min === max) return `= ${min}`
  if (!min && max) return `≤ ${max}`
  if (min && !max) return `≥ ${min}`
  return `${min} – ${max}`
}

const VersionFilter = ({ versionMin, versionMax, onApply, onClear }: VersionFilterProps) => {
  const [open, setOpen] = useState(false)
  const [min, setMin] = useState("")
  const [max, setMax] = useState("")

  const hasFilter = !!versionMin || !!versionMax

  const handleOpenChange = (visible: boolean) => {
    if (visible) {
      setMin(versionMin ?? "")
      setMax(versionMax ?? "")
    }
    setOpen(visible)
  }

  const handleApply = () => {
    onApply(min.trim() || undefined, max.trim() || undefined)
    setOpen(false)
  }

  const handleClear = () => {
    setMin("")
    setMax("")
    onClear()
    setOpen(false)
  }

  const handleClearChip = (event: MouseEvent<HTMLElement>) => {
    event.stopPropagation()
    handleClear()
  }

  const content = (
    <div className="version-filter-form">
      <Space.Compact className="version-filter-inputs">
        <Input
          value={min}
          onChange={(event) => setMin(event.target.value)}
          onPressEnter={handleApply}
          placeholder="From"
          allowClear
          size="small"
          aria-label="Version from"
        />
        <Input
          value={max}
          onChange={(event) => setMax(event.target.value)}
          onPressEnter={handleApply}
          placeholder="To"
          allowClear
          size="small"
          aria-label="Version to"
        />
      </Space.Compact>
      <div className="version-filter-hint">Leave a side empty for an open range</div>
      <Space className="version-filter-actions">
        <Button onClick={handleClear} disabled={!hasFilter}>
          Clear
        </Button>
        <Button type="primary" onClick={handleApply}>
          Apply
        </Button>
      </Space>
    </div>
  )

  return (
    <Popover content={content} trigger="click" open={open} onOpenChange={handleOpenChange} placement="bottomRight">
      <Button color="default" variant={hasFilter ? "filled" : "outlined"} icon={<FilterOutlined />}>
        <span className="version-filter-trigger">
          <span>Version: {formatChip(versionMin, versionMax)}</span>
          {hasFilter ? (
            <CloseCircleFilled
              className="version-filter-clear"
              onClick={handleClearChip}
              role="button"
              aria-label="Clear version filter"
            />
          ) : (
            <DownOutlined className="version-filter-caret" />
          )}
        </span>
      </Button>
    </Popover>
  )
}

export default VersionFilter
