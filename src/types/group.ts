import type { PaginatedResponse } from "./pagination.ts"
import type { RoleDto } from "./role.ts"
import type { User } from "./user.ts"

export interface Group {
  uid: string
  name: string
  accountUid: string
  accountName: string
  disabled: boolean
  roles: string[]
}

export interface AssignableGroup {
  uid: string
  name: string
  accountUid: string
  disabled: boolean
}

export type GroupsPaginatedResponse = PaginatedResponse<Group>

export interface GroupDto {
  uid: string
  name: string
  accountUid: string
  disabled: boolean
}

export interface SaveGroupDto {
  name: string
  accountUid: string
  disabled?: boolean
}

export interface GroupUsersDto {
  groupUid: string
  assignedUsers: User[]
  availableUsers: User[]
}

export interface GroupRolesDto {
  groupUid: string
  assignedRoles: RoleDto[]
  availableRoles: RoleDto[]
}
