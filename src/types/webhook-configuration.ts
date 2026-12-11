export const MAX_WEBHOOK_URL_LENGTH = 2048

export const WEBHOOK_EVENT_LABELS: Record<string, string> = {
  CASE_CREATED: "Case created",
  CASE_FILES_CHANGED: "Case files changed",
  REVISION_REJECTED: "Setup Rejected",
  REVISION_APPROVED: "Setup Approved",
  CASE_STATUS_CHANGED: "Case status changed",
  CASE_LOCKED: "Case locked",
  CASE_UNLOCKED: "Case unlocked",
}

export const formatWebhookEventType = (eventType: string) => WEBHOOK_EVENT_LABELS[eventType] ?? eventType

export const isHttpsUrl = (value: string) => {
  try {
    const url = new URL(value.trim())
    return url.protocol === "https:" && url.hostname.length > 0
  } catch {
    return false
  }
}

export interface WebhookConfigurationSummary {
  eventType: string
  url: string
  maskedToken: string
  createdAt: string
  updatedAt: string
}

export interface WebhookConfiguration extends WebhookConfigurationSummary {
  token: string
}

export interface WebhookConfigurationListResponse {
  items: WebhookConfigurationSummary[]
}

export interface WebhookEventTypesResponse {
  items: string[]
}
