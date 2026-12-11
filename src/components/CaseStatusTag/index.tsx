import { Tag } from "antd"
import type React from "react"

import { getCaseStatusLabel } from "../../utils/case-status.util.ts"

interface CaseStatusTagProps {
  status?: string | null
}

const CaseStatusTag: React.FC<CaseStatusTagProps> = ({ status }) =>
  status ? <Tag>{getCaseStatusLabel(status)}</Tag> : "-"

export default CaseStatusTag
