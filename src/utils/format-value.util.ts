export const formatValue = (value: unknown) => {
  if (value === null || value === undefined) return "-"
  if (typeof value === "boolean") return value ? "Yes" : "No"
  if (typeof value === "object") return JSON.stringify(value)
  return String(value)
}

export const formatFullName = (firstName?: string | null, lastName?: string | null) => {
  if (!firstName && !lastName) return ""
  return `${firstName || ""} ${lastName || ""}`.trim()
}

export const formatDateTime = (value: string | null | undefined, fallback = ""): string =>
  value ? new Date(value).toLocaleString() : fallback

export const formatDateTimeFromMillis = (value: number | null | undefined, fallback = "-"): string =>
  value ? new Date(value).toLocaleString() : fallback

export const formatDate = (value: string | null | undefined, fallback = "-"): string => {
  if (!value) return fallback
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return fallback
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
}

export const capitalize = (str: string) => str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
