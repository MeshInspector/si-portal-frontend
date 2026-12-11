import type { Configuration, ConfigurationType } from "./configuration.ts"

/** Resolved server-side from accountUid; null for DEFAULT presets. */
export interface ConfigurationSetAccount {
  uid: string
  name: string
}

/** Resolved server-side from userUid; null for ACCOUNT and DEFAULT presets. */
export interface ConfigurationSetUser {
  uid: string
  firstName: string
  lastName: string
  email: string
}

export interface ConfigurationSet {
  uid: string
  name: string
  version: string
  type: string
  appNames: string[]
  accountUid: string | null
  userUid: string | null
  account: ConfigurationSetAccount | null
  user: ConfigurationSetUser | null
  createdAt: string
  modifiedAt: string
  createdByUid: string
  modifiedByUid: string
  /** Always present, but empty on the list endpoint — only a single-set fetch fills it. */
  configurations: Configuration[]
}

export interface ConfigurationSetListResponse {
  items: ConfigurationSet[]
  totalCount: number
  totalPages: number
  pageNumber: number
  hasNext: boolean
  hasPrev: boolean
}

export interface CreateConfigurationSetRequest {
  name: string
  version: string
  type: ConfigurationType
  appNames: string[]
  accountUid?: string
  userUid?: string
}

export interface UpdateConfigurationSetRequest {
  name?: string
  appNames?: string[]
}
