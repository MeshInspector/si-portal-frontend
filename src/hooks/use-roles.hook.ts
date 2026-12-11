import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect } from "react"

import { UmsApiService } from "../services"
import type { RoleDto, SaveRoleDto } from "../types/role.ts"
import { useNotifications } from "./use-notifications.hook.ts"

interface UseRolesParams {
  enabled?: boolean
  accountUid?: string
  includeDisabled?: boolean
}

export const useRoles = ({ enabled = true, accountUid, includeDisabled = false }: UseRolesParams = {}) => {
  const { data: rolesData, isLoading: isLoadingRoles } = useQuery({
    queryKey: ["roles", accountUid],
    queryFn: () =>
      UmsApiService.getRoles({
        page: 0,
        size: 100,
        accountUid,
      }),
    enabled: enabled,
  })

  const roles = includeDisabled ? rolesData?.items || [] : rolesData?.items.filter((role) => !role.disabled) || []

  return {
    roles,
    isLoading: isLoadingRoles,
  }
}

export const useRoleManagement = () => {
  const { notification } = useNotifications()
  const queryClient = useQueryClient()

  const createRoleMutation = useMutation<RoleDto, Error, SaveRoleDto>({
    mutationFn: (payload) => UmsApiService.createRole(payload),
    onSuccess: () => {
      notification.success("Role created")
      queryClient.refetchQueries({ queryKey: ["roles"] })
    },
    onError: (error) => notification.error(error, "Failed to create role"),
  })

  const deleteRoleMutation = useMutation<void, Error, string>({
    mutationFn: (uid) => UmsApiService.deleteRole(uid),
    onSuccess: () => {
      notification.success("Role deleted")
      queryClient.refetchQueries({ queryKey: ["roles"] })
    },
    onError: (error) => notification.error(error, "Failed to delete role"),
  })

  return { createRoleMutation, deleteRoleMutation }
}

export const useRole = (uid: string) => {
  const { notification } = useNotifications()
  const queryClient = useQueryClient()

  const {
    data: role,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["role", uid],
    queryFn: () => UmsApiService.getRole(uid),
  })

  const { data: rolePermissions, isLoading: isPermissionsLoading } = useQuery({
    queryKey: ["role-permissions", uid],
    queryFn: () => UmsApiService.getRolePermissions(uid),
  })

  const updateRoleMutation = useMutation<RoleDto, Error, SaveRoleDto>({
    mutationFn: (payload) => UmsApiService.updateRole(uid, payload),
    onSuccess: () => {
      notification.success("Role updated")
      queryClient.refetchQueries({ queryKey: ["role", uid] })
      queryClient.refetchQueries({ queryKey: ["roles"] })
    },
    onError: (error) => notification.error(error, "Failed to update role"),
  })

  const permissionMutation = useMutation<void, Error, { permissionUid: string; assign: boolean }>({
    mutationFn: ({ permissionUid, assign }) =>
      assign
        ? UmsApiService.assignPermission(uid, permissionUid)
        : UmsApiService.unassignPermission(uid, permissionUid),
    onSuccess: () => {
      queryClient.setQueryData<RoleDto>(
        ["role", uid],
        (previous) => previous && { ...previous, autoUpgradePermissionList: false },
      )
      queryClient.refetchQueries({ queryKey: ["role-permissions", uid] })
      queryClient.refetchQueries({ queryKey: ["roles"] })
    },
    onError: (error) => notification.error(error, "Failed to update role permissions"),
  })

  useEffect(() => {
    if (error) {
      notification.error(error, "Failed to load role")
    }
  }, [error, notification])

  return {
    role,
    isLoading,
    assignedPermissions: rolePermissions?.assignedPermissions ?? [],
    availablePermissions: rolePermissions?.availablePermissions ?? [],
    isPermissionsLoading,
    updateRoleMutation,
    permissionMutation,
  }
}
