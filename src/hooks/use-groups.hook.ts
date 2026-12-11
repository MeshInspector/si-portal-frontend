import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect } from "react"

import { UmsApiService } from "../services"
import type { GroupDto, SaveGroupDto } from "../types/group.ts"
import { useNotifications } from "./use-notifications.hook.ts"

interface UseGroupsParams {
  enabled?: boolean
}

export const useGroups = ({ enabled = true }: UseGroupsParams = {}) => {
  const { data: groups = [], isLoading } = useQuery({
    queryKey: ["groups"],
    queryFn: () => UmsApiService.getGroups(),
    enabled,
  })

  return {
    groups,
    isLoading,
  }
}

export const useGroupManagement = () => {
  const { notification } = useNotifications()
  const queryClient = useQueryClient()

  const createGroupMutation = useMutation<GroupDto, Error, SaveGroupDto>({
    mutationFn: (payload) => UmsApiService.createGroup(payload),
    onSuccess: () => {
      notification.success("Group created")
      queryClient.refetchQueries({ queryKey: ["groups"] })
    },
    onError: (error) => notification.error(error, "Failed to create group"),
  })

  const deleteGroupMutation = useMutation<void, Error, string>({
    mutationFn: (uid) => UmsApiService.deleteGroup(uid),
    onSuccess: () => {
      notification.success("Group deleted")
      queryClient.refetchQueries({ queryKey: ["groups"] })
    },
    onError: (error) => notification.error(error, "Failed to delete group"),
  })

  return { createGroupMutation, deleteGroupMutation }
}

export const useGroup = (uid: string) => {
  const { notification } = useNotifications()
  const queryClient = useQueryClient()

  const {
    data: group,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["group", uid],
    queryFn: () => UmsApiService.getGroup(uid),
  })

  const { data: groupUsers, isLoading: isUsersLoading } = useQuery({
    queryKey: ["group-users", uid],
    queryFn: () => UmsApiService.getGroupUsers(uid),
  })

  const { data: groupRoles, isLoading: isRolesLoading } = useQuery({
    queryKey: ["group-roles", uid],
    queryFn: () => UmsApiService.getGroupRoles(uid),
  })

  const updateGroupMutation = useMutation<GroupDto, Error, SaveGroupDto>({
    mutationFn: (payload) => UmsApiService.updateGroup(uid, payload),
    onSuccess: () => {
      notification.success("Group updated")
      queryClient.refetchQueries({ queryKey: ["group", uid] })
      queryClient.refetchQueries({ queryKey: ["groups"] })
    },
    onError: (error) => notification.error(error, "Failed to update group"),
  })

  const memberMutation = useMutation<void, Error, { userUid: string; assign: boolean }>({
    mutationFn: ({ userUid, assign }) =>
      assign ? UmsApiService.assignGroup(userUid, uid) : UmsApiService.unassignGroup(userUid, uid),
    onSuccess: () => {
      queryClient.refetchQueries({ queryKey: ["group-users", uid] })
    },
    onError: (error) => notification.error(error, "Failed to update group members"),
  })

  const roleMutation = useMutation<void, Error, { roleUid: string; assign: boolean }>({
    mutationFn: ({ roleUid, assign }) =>
      assign ? UmsApiService.assignGroupRole(uid, roleUid) : UmsApiService.unassignGroupRole(uid, roleUid),
    onSuccess: () => {
      queryClient.refetchQueries({ queryKey: ["group-roles", uid] })
      queryClient.refetchQueries({ queryKey: ["groups"] })
    },
    onError: (error) => notification.error(error, "Failed to update group roles"),
  })

  useEffect(() => {
    if (error) {
      notification.error(error, "Failed to load group")
    }
  }, [error, notification])

  return {
    group,
    isLoading,
    assignedUsers: groupUsers?.assignedUsers ?? [],
    availableUsers: groupUsers?.availableUsers ?? [],
    isUsersLoading,
    assignedRoles: groupRoles?.assignedRoles ?? [],
    availableRoles: groupRoles?.availableRoles ?? [],
    isRolesLoading,
    updateGroupMutation,
    memberMutation,
    roleMutation,
  }
}
