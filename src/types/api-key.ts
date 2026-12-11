export const MAX_API_KEYS_PER_ACCOUNT = 3

export interface ApiKeySummary {
  apiKeyId: string
  maskedKey: string
  accountUid: string
  createdByUid: string
  createdAt: number
  expireAt: number | null
  name: string | null
}

export interface ApiKey {
  apiKey: string
  apiKeyId: string
  accountUid: string
  createdByUid: string
  createdAt: number
  expireAt: number | null
  name: string | null
}

export interface ApiKeyListResponse {
  items: ApiKeySummary[]
}
