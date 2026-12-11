import { Tag } from "antd"
import type React from "react"

import { formatCaseType, getCaseTypeColor } from "../../utils/case-type.util.ts"

interface CaseTypeTagProps {
  caseType?: string | null
}

const CaseTypeTag: React.FC<CaseTypeTagProps> = ({ caseType }) =>
  caseType ? <Tag color={getCaseTypeColor(caseType)}>{formatCaseType(caseType)}</Tag> : "-"

export default CaseTypeTag
