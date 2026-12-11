export type EffectiveConfigurationSourceType = "default" | "account" | "user"

export type EffectiveConfigurationStrategy = "json-merge" | "direct-override"

export interface EffectiveConfigurationSource {
  type: EffectiveConfigurationSourceType
  uid: string
  accountUid: string | null
  userUid: string | null
  version: string
  mimeType: string
  checksum: string
}

export interface EffectiveConfiguration {
  uid: string | null
  appName: string
  configName: string
  type: string
  version: string
  mimeType: string
  strategy: EffectiveConfigurationStrategy
  strategyVersion: number
  downloadUrl: string
  checksum: string
  sources: EffectiveConfigurationSource[]
  createdAt: string | null
  modifiedAt: string | null
  mergeInputHash: string | null
  targetUserUid: string | null
  targetAccountUid: string | null
  requestedMaxVersion: string | null
}

export interface EffectiveConfigurationListResponse {
  items: EffectiveConfiguration[]
  totalCount: number
  totalPages: number
  pageNumber: number
  hasNext: boolean
  hasPrev: boolean
}
