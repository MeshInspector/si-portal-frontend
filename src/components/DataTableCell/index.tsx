import { Grid, Tooltip } from "antd"
import type React from "react"

import Copyable from "../Copyable"
import HighlightedText from "../HighlightedText"

const MAX_CELL_TEXT_LENGTH = 10

interface DataTableCellProps {
  value: string | null | undefined
  highlighted?: boolean
  truncated?: boolean
  highlight?: string
}

const DataTableCell: React.FC<DataTableCellProps> = ({
  value,
  highlighted = false,
  truncated = false,
  highlight = "",
}) => {
  const screens = Grid.useBreakpoint()
  const text = value || "-"
  const isTruncated = truncated && screens.md !== false && text.length > MAX_CELL_TEXT_LENGTH
  const displayText = isTruncated ? `${text.slice(0, MAX_CELL_TEXT_LENGTH)}…` : text

  return (
    <Copyable value={value}>
      <Tooltip title={isTruncated ? text : undefined}>
        <HighlightedText text={displayText} highlight={highlighted ? highlight : ""} />
      </Tooltip>
    </Copyable>
  )
}

export default DataTableCell
