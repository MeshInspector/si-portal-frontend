import type { PaginatedResponse } from "./pagination.ts"

export interface RoleExtendedDto {
  uid: string
  name: string
  accountUid: string
  accountName: string
  disabled: boolean
  systemRole: boolean
  permissions: string[]
  roleTemplateUid: string | null
  roleTemplateName: string | null
  clientEditable: boolean
}

export interface RoleDto {
  uid: string
  name: string
  accountUid: string
  disabled?: boolean
  code?: string | null
  description?: string | null
  systemRole?: boolean
  autoAssignToUsers?: boolean
  autoAssignToGroups?: boolean
  autoUpgradePermissionList?: boolean
  clientEditable?: boolean
}

export interface SaveRoleDto {
  name: string
  accountUid: string
  description?: string | null
  disabled?: boolean
  autoAssignToUsers: boolean
  autoAssignToGroups: boolean
}

export interface PermissionDto {
  uid: string
  name: string
  code: string
  description?: string | null
}

export interface RolePermissionsDto {
  roleUid: string
  assignedPermissions: PermissionDto[]
  availablePermissions: PermissionDto[]
}

export const isRoleEditable = (role: Pick<RoleDto, "systemRole" | "clientEditable">) =>
  !role.systemRole && role.clientEditable !== false

export interface UserRolesDto {
  userUid: string
  assignedRoles: RoleDto[]
  availableRoles: RoleDto[]
}

export type RolePaginatedResponse = PaginatedResponse<RoleExtendedDto>
