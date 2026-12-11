import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Button, Empty, Skeleton, Typography } from "antd"
import { useEffect, useState } from "react"

import "./styles.css"
import CenteredCard from "../../components/CenteredCard"
import EditableField from "../../components/EditableField"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { UmsApiService } from "../../services"
import type { PatchCurrentUserDto } from "../../types/user.ts"
import { formatFullName } from "../../utils/format-value.util.ts"
import ChangePasswordModal from "./ChangePasswordModal.tsx"

const { Text } = Typography

const UserProfilePage = () => {
  const queryClient = useQueryClient()
  const { notification } = useNotifications()
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false)

  const {
    data: user,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["user-current"],
    queryFn: () => UmsApiService.getCurrentUser(),
  })

  useEffect(() => {
    if (error) {
      notification.error(error as Error, "Failed to load user data")
    }
  }, [error, notification])

  const updateUserMutation = useMutation({
    mutationFn: (payload: PatchCurrentUserDto) => UmsApiService.patchCurrentUser(payload),
    onSuccess: () => {
      notification.success("Profile updated")
      queryClient.invalidateQueries({ queryKey: ["user-current"] })
      queryClient.invalidateQueries({ queryKey: ["user-permissions"] })
    },
    onError: (err) => {
      notification.error(err as Error, "Failed to update profile")
    },
  })

  return (
    <>
      <CenteredCard title="User Profile" className="user-profile-card">
        {isLoading ? (
          <Skeleton active paragraph={{ rows: 4 }} />
        ) : !user ? (
          <Empty description="No user data" />
        ) : (
          <div className="user-profile-fields">
            <div className="user-profile-row">
              <Text strong className="user-profile-label">
                Name
              </Text>
              <span className="user-profile-value">
                <EditableField
                  display={formatFullName(user.firstName, user.lastName) || "-"}
                  inputs={[
                    { value: user.firstName ?? "", placeholder: "First name", required: true, ariaLabel: "First name" },
                    { value: user.lastName ?? "", placeholder: "Last name", required: true, ariaLabel: "Last name" },
                  ]}
                  onSave={([firstName, lastName]) => updateUserMutation.mutateAsync({ firstName, lastName })}
                  isSaving={updateUserMutation.isPending}
                  canEdit
                />
              </span>
            </div>
            <div className="user-profile-row">
              <Text strong className="user-profile-label">
                Email
              </Text>
              <span className="user-profile-value">{user.email}</span>
            </div>
            <div className="user-profile-row">
              <Text strong className="user-profile-label">
                Password
              </Text>
              <span className="user-profile-value user-profile-password">
                <Text type="secondary">••••••••</Text>
                <Button size="small" onClick={() => setIsPasswordModalOpen(true)}>
                  Change password
                </Button>
              </span>
            </div>
            <div className="user-profile-row">
              <Text strong className="user-profile-label">
                Organization
              </Text>
              <span className="user-profile-value">{user.accountName}</span>
            </div>
          </div>
        )}
      </CenteredCard>
      <ChangePasswordModal open={isPasswordModalOpen} onClose={() => setIsPasswordModalOpen(false)} />
    </>
  )
}

export default UserProfilePage
