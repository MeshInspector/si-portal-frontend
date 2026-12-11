import { ECaseFileStatus } from "../types/case-file.ts"

export const getCaseFileStatusLabel = (status: ECaseFileStatus): string => {
  switch (status) {
    case ECaseFileStatus.Pending:
      return "Pending"
    case ECaseFileStatus.Uploaded:
      return "Uploaded"
    case ECaseFileStatus.Reupload:
      return "Reupload"
    default:
      return "Unknown"
  }
}

const ITEM_STATUS_LABELS: Record<string, string> = {
  UPLOADED: "Uploaded",
  SYNCHRONIZING: "Synchronizing",
  PENDING: "Pending",
  REUPLOAD: "Reupload",
}

const ITEM_STATUS_COLORS: Record<string, string> = {
  UPLOADED: "green",
  SYNCHRONIZING: "purple",
  PENDING: "blue",
  REUPLOAD: "orange",
}

export const getItemStatusLabel = (status: string): string => ITEM_STATUS_LABELS[status] ?? "Unknown"

export const getItemStatusColor = (status: string): string => ITEM_STATUS_COLORS[status] ?? "default"
