import type { PaginatedResponse } from "./pagination.ts"

export interface User {
  uid: string
  firstName: string
  lastName: string
  email: string
  disabled: boolean
  username?: string
  accountUid?: string
  accountName: string
  systemUser: boolean
  roles?: string[]
  createdAt?: string
}

export interface UpdateUserDto {
  firstName: string
  lastName: string
  disabled: boolean
}

export interface PatchCurrentUserDto {
  firstName?: string
  lastName?: string
}
export type UsersPaginatedResponse = PaginatedResponse<User>
