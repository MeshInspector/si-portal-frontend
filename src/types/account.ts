import type { InvitationResponse } from "./invitation.ts"
import type { PaginatedResponse } from "./pagination.ts"

export interface Account {
  uid: string
  accountName: string
  ownerUid?: string
  disabled: boolean
  appName: string
  systemAccount: boolean
  billingState?: AccountBillingState | null
  parentAccountUid?: string | null
  parentAccountName?: string | null
}

export interface AccountBillingState {
  planCode: string
  planName: string
  planExpiryDate?: string | null
  billingPlanStatus: string
  accessStatus: string
  canPerformBillableOperations: boolean
  balanceSnapshot: number
}

export interface AccountWithOwner {
  uid: string
  accountName: string
  disabled: boolean
  ownerUid?: string | null
  ownerFirstName: string
  ownerLastName: string
  ownerEmail: string
  billingState?: AccountBillingState | null
  parentAccountUid?: string | null
}

export interface CreateSubAccountRequest {
  accountName: string
  emails: string[]
  redirectTo?: string
  defaultRegion?: string
  enabledRegions?: string[]
}

export interface SubAccountResponse {
  accountUid: string
  accountName: string
  billingProfileCreated: boolean
  invitations: InvitationResponse[]
  defaultRegion: string | null
  enabledRegions: string[] | null
}

export interface UpdateAccountDto {
  accountName: string
}

export interface AccountList {
  items: Account[]
  totalCount: number
  page: number
  pageSize: number
}

export type AccountWithOwnerList = PaginatedResponse<AccountWithOwner>

export interface AccountRegion {
  region: string
  name: string
  isDefault: boolean
  isEnabled: boolean
}

export interface AccountRegions {
  defaultRegion: string
  regions: AccountRegion[]
}

export interface UpdateAccountRegionsRequest {
  defaultRegion: string
  enabledRegions?: string[]
}
