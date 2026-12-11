import { ECaseStatus } from "../types/case"
import { capitalize } from "./format-value.util.ts"

export const getCaseStatusLabel = (status?: string): string => {
  if (!status) return "-"
  return status
    .split("_")
    .map((chunk) => capitalize(chunk))
    .join(" ")
}

const statusToColorMap: { [key: string]: string } = {
  [ECaseStatus.APPROVED]: "success",
  [ECaseStatus.REJECTED]: "error",
}

export const getCaseStatusColor = (status?: string): string => {
  return status ? statusToColorMap[status] || "default" : "default"
}

export const isCaseStatusFinal = (status?: string): boolean => {
  return status === ECaseStatus.APPROVED || status === ECaseStatus.REJECTED
}

export const canApproveCase = (status?: string): boolean => {
  return !isCaseStatusFinal(status) && status !== ECaseStatus.APPROVED
}

export const canRejectCase = (status?: string): boolean => {
  return !isCaseStatusFinal(status) && status !== ECaseStatus.REJECTED
}
