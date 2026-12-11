import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect, useState } from "react"

import { AmsApiService } from "../services"
import type { InvitationResponse } from "../types/invitation.ts"
import { useNotifications } from "./use-notifications.hook.ts"

interface UseInvitationsParams {
  currentCursor?: string
  emailFilter?: string
  statusFilter?: string
  accountUidFilter?: string
  onCursorReset?: () => void
}

export const useInvitations = ({
  currentCursor,
  emailFilter,
  statusFilter,
  accountUidFilter,
  onCursorReset,
}: UseInvitationsParams) => {
  const { notification } = useNotifications()
  const queryClient = useQueryClient()
  const [invitations, setInvitations] = useState<InvitationResponse[]>([])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(false)

  const {
    data: invitationListResponse,
    isLoading,
    error,
    isFetching,
  } = useQuery({
    queryKey: ["invitations", currentCursor ?? "initial", emailFilter, statusFilter, accountUidFilter],
    queryFn: () => AmsApiService.getInvitations(currentCursor, emailFilter, statusFilter, accountUidFilter),
  })

  const sendInvitationMutation = useMutation({
    mutationFn: ({
      email,
      roleUids,
      accountUid,
      redirectTo,
    }: {
      email: string
      roleUids: string[]
      accountUid: string | undefined
      redirectTo: string | undefined
    }) => AmsApiService.sendInvitation(email, false, roleUids, accountUid, redirectTo),
    onSuccess: (invitation) => {
      if (invitation.emailSent) {
        notification.success("Invitation sent successfully")
      } else {
        notification.info("No email was sent", "This email already has an active or accepted invitation")
      }
      onCursorReset?.()
      queryClient.refetchQueries({ queryKey: ["invitations"] })
    },
    onError: (error) => {
      notification.error(error, "Failed to send invitation")
    },
  })

  const resendInvitationMutation = useMutation({
    mutationFn: (email: string) => AmsApiService.sendInvitation(email, true, undefined, accountUidFilter),
    onSuccess: () => {
      notification.success("Invitation resent successfully")
      onCursorReset?.()
      queryClient.refetchQueries({ queryKey: ["invitations"] })
    },
    onError: (error) => {
      notification.error(error, "Failed to resend invitation")
    },
  })

  const cancelInvitationMutation = useMutation({
    mutationFn: (uid: string) => AmsApiService.cancelInvitation(uid),
    onSuccess: () => {
      notification.success("Invitation cancelled successfully")
      onCursorReset?.()
      queryClient.refetchQueries({ queryKey: ["invitations"] })
    },
    onError: (error) => {
      notification.error(error, "Failed to cancel invitation")
    },
  })

  const deleteInvitationMutation = useMutation({
    mutationFn: (uid: string) => AmsApiService.deleteInvitation(uid),
    onSuccess: () => {
      notification.success("Invitation deleted successfully")
      onCursorReset?.()
      queryClient.refetchQueries({ queryKey: ["invitations"] })
    },
    onError: (error) => {
      notification.error(error, "Failed to delete invitation")
    },
  })

  useEffect(() => {
    if (invitationListResponse) {
      setInvitations(invitationListResponse.items)
      setNextCursor(invitationListResponse.nextCursor)
      setHasMore(invitationListResponse.hasMore)
    }
  }, [invitationListResponse])

  useEffect(() => {
    if (error) {
      notification.error(error, "Failed to load invitations")
    }
  }, [error, notification])

  return {
    invitations,
    nextCursor,
    hasMore,
    isLoading,
    isFetching,
    sendInvitationMutation,
    resendInvitationMutation,
    cancelInvitationMutation,
    deleteInvitationMutation,
  }
}
