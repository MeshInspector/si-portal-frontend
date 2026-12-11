import type { ReactNode } from "react"

import { ECaseType } from "../../types/case.ts"
import { CASE_TYPE_LABELS } from "../../utils/case-type.util.ts"
import { AlignersIcon, BracesIcon, ModelPreparationIcon, NightGuardsIcon, RetainerIcon } from "../CaseTypeIcons"

export interface CaseTypeOption {
  value: ECaseType
  label: string
  icon: ReactNode
  disabled: boolean
}

export const CASE_TYPE_OPTIONS: CaseTypeOption[] = [
  { value: ECaseType.ALIGNERS, label: CASE_TYPE_LABELS[ECaseType.ALIGNERS], icon: <AlignersIcon />, disabled: false },
  { value: ECaseType.RETAINER, label: CASE_TYPE_LABELS[ECaseType.RETAINER], icon: <RetainerIcon />, disabled: false },
  {
    value: ECaseType.NIGHTGUARDS,
    label: CASE_TYPE_LABELS[ECaseType.NIGHTGUARDS],
    icon: <NightGuardsIcon />,
    disabled: false,
  },
  { value: ECaseType.BRACES, label: CASE_TYPE_LABELS[ECaseType.BRACES], icon: <BracesIcon />, disabled: true },
  {
    value: ECaseType.MODEL_PREPARATION,
    label: CASE_TYPE_LABELS[ECaseType.MODEL_PREPARATION],
    icon: <ModelPreparationIcon />,
    disabled: false,
  },
]
