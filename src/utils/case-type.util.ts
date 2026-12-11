import { ECaseType } from "../types/case.ts"
import { capitalize } from "./format-value.util.ts"

export const CASE_TYPES = [
  ECaseType.ALIGNERS,
  ECaseType.RETAINER,
  ECaseType.NIGHTGUARDS,
  ECaseType.BRACES,
  ECaseType.VENEER,
  ECaseType.MODEL_PREPARATION,
] as const

export const CASE_TYPE_LABELS: Record<string, string> = {
  [ECaseType.ALIGNERS]: "Aligners",
  [ECaseType.RETAINER]: "Retainer",
  [ECaseType.NIGHTGUARDS]: "Night guards",
  [ECaseType.BRACES]: "Braces",
  [ECaseType.VENEER]: "Veneer",
  [ECaseType.MODEL_PREPARATION]: "Model Preparation",
  // Legacy values still present in older cases
  ORTHODONTICAL: "Aligners",
  ORTHODONTIC: "Aligners",
}

export const formatCaseType = (caseType?: string | null): string => {
  if (!caseType) return "-"
  const upper = caseType.toUpperCase()
  return CASE_TYPE_LABELS[upper] || capitalize(upper)
}

const caseTypeToColorMap: Record<string, string> = {
  [ECaseType.NIGHTGUARDS]: "purple",
  [ECaseType.RETAINER]: "gold",
  [ECaseType.ALIGNERS]: "geekblue",
  [ECaseType.MODEL_PREPARATION]: "cyan",
  // Legacy values still present in older cases
  ORTHODONTICAL: "geekblue",
  ORTHODONTIC: "geekblue",
}

export const getCaseTypeColor = (caseType?: string | null): string =>
  (caseType && caseTypeToColorMap[caseType.toUpperCase()]) || "green"
