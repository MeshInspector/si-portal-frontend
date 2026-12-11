export interface AuthUser {
  given_name: string
  family_name: string
  email: string
}

export const renderUser = (user: AuthUser) =>
  `${user.email}${user.given_name && user.family_name ? ` (${user.given_name} ${user.family_name})` : ""}`

export const PERMISSION_CODES = {
  CMS_CASES_WRITE: "cms_cases_write",
  CMS_CASES_UNLOCK: "cms_cases_unlock",
  CMS_CASES_READ: "cms_cases_read",
  ACCOUNT_ADMIN: "account_admin",
  ACCOUNT_OWNER: "account_owner",
  ROOT_ADMIN: "root_admin",
  MANAGE_EXTERNAL_IDP: "manage_external_idp",
  ALLOW_CREATE_NEW_CASE: "allow_create_new_case",
  VIEW_ALL_ACCOUNT_CASES: "view_all_account_cases",
  MANAGE_SUB_ACCOUNTS: "manage_sub_accounts",
  MANAGE_WEBHOOK_CONFIGURATIONS: "manage_webhook_configurations",
  MANAGE_REGIONS: "can_manage_regions",
}

export type PermissionCode = (typeof PERMISSION_CODES)[keyof typeof PERMISSION_CODES]

export interface UserPermission {
  permissionUid?: string | null
  permissionCode?: PermissionCode | null
}

export interface UserRole {
  uid: string
  name: string
}

export interface BillingState {
  planCode: string | null
  planName: string | null
  planExpiryDate: string | null
  billingPlanStatus: string | null
  accessStatus: string | null
  balanceSnapshot: number | null
  canPerformBillableOperations: boolean | null
}

export interface UserEffectivePermissions {
  userUid: string
  userEmail: string
  firstName: string | null
  lastName: string | null
  disabled: boolean
  username: string
  accountUid: string
  accountName: string
  permissions?: UserPermission[]
  billingState?: BillingState | null
  topRole?: UserRole | null
  lastPaymentStatus?: string | null
  parentAccountUid?: string | null
  parentAccountName?: string | null
}
