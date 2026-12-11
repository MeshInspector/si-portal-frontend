export type ConfigurationType = "DEFAULT" | "ACCOUNT" | "USER"

export interface Configuration {
  type: string
  uid: string
  accountUid: string | null
  userUid: string | null
  appName: string
  configName: string
  version: string
  downloadUrl: string
  mimeType: string
  checksum: string
  configurationSetUid?: string | null
}

export interface ConfigurationListResponse {
  items: Configuration[]
  totalCount: number
  totalPages: number
  pageNumber: number
  hasNext: boolean
  hasPrev: boolean
}

export interface InitiateUploadResponse {
  uploadToken: string
  presignedUrl: string
  expiresAt: string
}

export interface CreateConfigurationRequest {
  appName: string
  configName: string
  version: string
  mimeType: string
  type: ConfigurationType
  accountUid?: string
  userUid?: string
  configurationSetUid?: string
}

export interface CopyConfigurationRequest {
  version?: string
  appName?: string
  type?: ConfigurationType
  accountUid?: string
  userUid?: string
  configurationSetUid?: string
}

export interface AppVersion {
  appName: string
  latestVersion: string
  updatedAt?: string
}
