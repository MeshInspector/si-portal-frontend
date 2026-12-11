import type { Account, AccountList, AccountWithOwnerList, UpdateAccountDto } from "../types/account.ts"
import type { UserEffectivePermissions } from "../types/auth.ts"
import type { AssignableGroup, Group, GroupDto, GroupRolesDto, GroupUsersDto, SaveGroupDto } from "../types/group.ts"
import type { RoleDto, RolePaginatedResponse, RolePermissionsDto, SaveRoleDto, UserRolesDto } from "../types/role.ts"
import type { PatchCurrentUserDto, UpdateUserDto, User, UsersPaginatedResponse } from "../types/user.ts"
import { parseError } from "../utils/error.util.ts"
import { createApiClient, resolveApiBaseUrl } from "./api-client.ts"

export interface RolesQueryParams {
  page?: number
  size?: number
  searchTerm?: string
  accountUid?: string
  sort?: string
}

const apiClient = createApiClient(resolveApiBaseUrl(import.meta.env.VITE_UMS_API_URL))

// biome-ignore lint/complexity/noStaticOnlyClass: unites api methods in one class
export class UmsApiService {
  static async getUserPermissions(): Promise<UserEffectivePermissions> {
    try {
      const response = await apiClient.get<UserEffectivePermissions>(`/v1/users/current/permissions`)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getCurrentUser(): Promise<User> {
    try {
      const response = await apiClient.get<User>("/v1/users/current")
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async patchCurrentUser(payload: PatchCurrentUserDto): Promise<User> {
    try {
      const response = await apiClient.patch<User>("/v1/users/current", payload)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getCurrentAccountUsers(
    page: number,
    size: number,
    searchTerm?: string,
    sort?: string,
  ): Promise<UsersPaginatedResponse> {
    try {
      const response = await apiClient.get<UsersPaginatedResponse>("/v1/accounts/current/users", {
        params: {
          page: page - 1,
          size,
          ...(sort ? { sort } : {}),
          ...(searchTerm ? { searchTerm } : {}),
        },
      })
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getAccountUsers(accountUid: string, page: number, size: number): Promise<UsersPaginatedResponse> {
    try {
      const response = await apiClient.get<UsersPaginatedResponse>(`/v1/accounts/${accountUid}/users`, {
        params: { page: page - 1, size },
      })
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getAccountUsersByPermission(
    options: {
      accountUid?: string | null
      page?: number
      size?: number
      searchTerm?: string
      includePermission?: string
      excludePermission?: string
    } = {},
  ): Promise<UsersPaginatedResponse> {
    try {
      const { accountUid, page = 1, size = 100, searchTerm, includePermission, excludePermission } = options
      const path = `/v1/accounts/${accountUid ?? "current"}/users/by-permission`
      const response = await apiClient.get<UsersPaginatedResponse>(path, {
        params: {
          page: page - 1,
          size,
          ...(searchTerm ? { searchTerm } : {}),
          ...(includePermission ? { includePermission } : {}),
          ...(excludePermission ? { excludePermission } : {}),
        },
      })
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getAllUsers(page: number, size: number, searchTerm?: string): Promise<UsersPaginatedResponse> {
    try {
      const response = await apiClient.get<UsersPaginatedResponse>("/v1/users", {
        params: {
          page: page - 1,
          size,
          ...(searchTerm ? { searchTerm } : {}),
        },
      })
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getUser(uid: string): Promise<User> {
    try {
      const response = await apiClient.get<User>(`/v1/users/${uid}`)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getUserRoles(uid: string): Promise<UserRolesDto> {
    try {
      const response = await apiClient.get<UserRolesDto>(`/v1/users/${uid}/roles`)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async updateUser(uid: string, payload: UpdateUserDto): Promise<User> {
    try {
      const response = await apiClient.put<User>(`/v1/users/${uid}`, payload)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async deleteUser(uid: string): Promise<void> {
    try {
      await apiClient.delete(`/v1/users/${uid}`, { data: {} })
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async assignRole(userUid: string, roleUid: string): Promise<void> {
    try {
      await apiClient.post(`/v1/users/${userUid}/roles/${roleUid}`, {})
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async unassignRole(userUid: string, roleUid: string): Promise<void> {
    try {
      await apiClient.delete(`/v1/users/${userUid}/roles/${roleUid}`, { data: {} })
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async assignGroup(userUid: string, groupUid: string): Promise<void> {
    try {
      await apiClient.post(`/v1/users/${userUid}/groups/${groupUid}`, {})
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async unassignGroup(userUid: string, groupUid: string): Promise<void> {
    try {
      await apiClient.delete(`/v1/users/${userUid}/groups/${groupUid}`, { data: {} })
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getAccounts(page: number, pageSize: number, searchTerm: string): Promise<AccountList> {
    try {
      const queryParams: Record<string, string | number> = {
        page: page - 1,
        size: pageSize,
      }

      if (searchTerm) queryParams.searchTerm = searchTerm

      const response = await apiClient.get<AccountList>("/v1/accounts", {
        params: queryParams,
      })

      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getSubAccounts(searchTerm: string): Promise<AccountWithOwnerList> {
    try {
      const response = await apiClient.get<AccountWithOwnerList>("/v1/accounts/current/sub-accounts", {
        params: searchTerm ? { searchTerm } : undefined,
      })
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getAccount(uid: string): Promise<Account> {
    try {
      const response = await apiClient.get<Account>(`/v1/accounts/${uid}`)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getAccountCurrent(): Promise<Account> {
    try {
      const response = await apiClient.get<Account>("/v1/accounts/current")
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async updateAccount(payload: UpdateAccountDto): Promise<Account> {
    try {
      const response = await apiClient.patch<Account>("/v1/accounts/current", payload)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getRoles(params: RolesQueryParams = {}): Promise<RolePaginatedResponse> {
    try {
      const { page = 0, size = 100, searchTerm, accountUid, sort } = params

      const queryParams: Record<string, string | number> = {
        page,
        size,
      }

      if (searchTerm) {
        queryParams.searchTerm = searchTerm
      }
      if (sort) {
        queryParams.sort = sort
      }

      const endpoint = accountUid ? `/v1/accounts/${accountUid}/roles` : "/v1/accounts/current/roles"

      const response = await apiClient.get<RolePaginatedResponse>(endpoint, {
        params: queryParams,
      })
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getGroups(): Promise<Group[]> {
    try {
      const response = await apiClient.get<{ groups: Group[] }>("/v1/accounts/current/groups")
      return response.data.groups ?? []
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getAssignableGroups(accountUid?: string | null): Promise<AssignableGroup[]> {
    try {
      if (accountUid) {
        const response = await apiClient.get<{ groups: Group[] }>("/v1/groups")
        return (response.data.groups ?? []).filter((group) => group.accountUid === accountUid)
      }
      const response = await apiClient.get<{
        assignedGroups: AssignableGroup[]
        availableGroups: AssignableGroup[]
      }>("/v1/users/current/groups")
      return [...(response.data.assignedGroups ?? []), ...(response.data.availableGroups ?? [])]
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getRole(uid: string): Promise<RoleDto> {
    try {
      const response = await apiClient.get<RoleDto>(`/v1/roles/${uid}`)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async createRole(payload: SaveRoleDto): Promise<RoleDto> {
    try {
      const response = await apiClient.post<RoleDto>("/v1/roles/", payload)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async updateRole(uid: string, payload: SaveRoleDto): Promise<RoleDto> {
    try {
      const response = await apiClient.put<RoleDto>(`/v1/roles/${uid}`, payload)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async deleteRole(uid: string): Promise<void> {
    try {
      await apiClient.delete(`/v1/roles/${uid}`, { data: {} })
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getRolePermissions(roleUid: string): Promise<RolePermissionsDto> {
    try {
      const response = await apiClient.get<RolePermissionsDto>(`/v1/roles/${roleUid}/permissions`)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async assignPermission(roleUid: string, permissionUid: string): Promise<void> {
    try {
      await apiClient.post(`/v1/roles/${roleUid}/permissions/${permissionUid}`, {})
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async unassignPermission(roleUid: string, permissionUid: string): Promise<void> {
    try {
      await apiClient.delete(`/v1/roles/${roleUid}/permissions/${permissionUid}`, { data: {} })
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getGroup(uid: string): Promise<GroupDto> {
    try {
      const response = await apiClient.get<GroupDto>(`/v1/groups/${uid}`)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async createGroup(payload: SaveGroupDto): Promise<GroupDto> {
    try {
      const response = await apiClient.post<GroupDto>("/v1/groups/", payload)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async updateGroup(uid: string, payload: SaveGroupDto): Promise<GroupDto> {
    try {
      const response = await apiClient.put<GroupDto>(`/v1/groups/${uid}`, payload)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async deleteGroup(uid: string): Promise<void> {
    try {
      await apiClient.delete(`/v1/groups/${uid}`, { data: {} })
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getGroupUsers(groupUid: string): Promise<GroupUsersDto> {
    try {
      const response = await apiClient.get<GroupUsersDto>(`/v1/groups/${groupUid}/users`)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getGroupRoles(groupUid: string): Promise<GroupRolesDto> {
    try {
      const response = await apiClient.get<GroupRolesDto>(`/v1/groups/${groupUid}/roles`)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async assignGroupRole(groupUid: string, roleUid: string): Promise<void> {
    try {
      await apiClient.post(`/v1/groups/${groupUid}/roles/${roleUid}`, {})
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async unassignGroupRole(groupUid: string, roleUid: string): Promise<void> {
    try {
      await apiClient.delete(`/v1/groups/${groupUid}/roles/${roleUid}`, { data: {} })
    } catch (error) {
      throw new Error(parseError(error))
    }
  }
}
