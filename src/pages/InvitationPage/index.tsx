import { useMutation, useQuery } from "@tanstack/react-query"
import { useNavigate, useParams } from "@tanstack/react-router"
import { Button, Result, Skeleton, Space } from "antd"
import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { usePortalAuth } from "../../contexts/PortalAuthContext.tsx"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { AmsApiService } from "../../services"
import { EInvitationStatus } from "../../types/invitation.ts"

const InvitationPage = () => {
  const { uid } = useParams({ from: "/invitations/$uid" })
  const navigate = useNavigate()
  const { signOut } = usePortalAuth()
  const { user } = useUserPermissions()
  const { notification } = useNotifications()

  const {
    data: invitation,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["invitation", uid],
    queryFn: () => AmsApiService.getInvitationByUid(uid),
    retry: false,
  })

  const join = useMutation({
    mutationFn: () => AmsApiService.joinInvitation(uid),
    // a full reload drops every cache that still belongs to the old account
    onSuccess: () => window.location.assign("/cases"),
    onError: (joinError: Error) => notification.error(joinError, "Could not accept the invitation"),
  })

  const goToCases = () => navigate({ to: "/cases" })

  if (isLoading) {
    return <Skeleton active />
  }

  if (error || !invitation) {
    return (
      <Result
        status="error"
        title="This invitation cannot be opened"
        subTitle={`${error?.message ?? ""} You are signed in as ${user.userEmail}. If the invitation was sent to another email, sign out and open the link from the email again.`}
        extra={
          <Space wrap>
            <Button onClick={goToCases}>Go to cases</Button>
            <Button type="primary" onClick={signOut}>
              Sign out
            </Button>
          </Space>
        }
      />
    )
  }

  if (invitation.status !== EInvitationStatus.PENDING) {
    return (
      <Result
        status="info"
        title={`This invitation is ${invitation.status.toLowerCase()}`}
        subTitle="Ask the administrator of the organization to send a new invitation."
        extra={
          <Button type="primary" onClick={goToCases}>
            Go to cases
          </Button>
        }
      />
    )
  }

  return (
    <Result
      status="warning"
      title={`You've been invited to join ${invitation.accountName}`}
      subTitle={`If you accept, you will lose access to all cases and data of ${user.accountName}, and you will get access to the cases of ${invitation.accountName}.`}
      extra={
        <Space wrap>
          <Button onClick={goToCases} disabled={join.isPending}>
            Not now
          </Button>
          <Button type="primary" danger loading={join.isPending} onClick={() => join.mutate()}>
            Accept and switch organization
          </Button>
        </Space>
      }
    />
  )
}

export default InvitationPage
