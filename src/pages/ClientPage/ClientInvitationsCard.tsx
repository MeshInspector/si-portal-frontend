import { LeftOutlined, RightOutlined } from "@ant-design/icons"
import { App as AntApp, Button, Card, Empty, Table, Typography } from "antd"
import { useState } from "react"

import InviteMember from "../../components/icons/InviteMember.tsx"
import SendInvitationModal from "../../components/SendInvitationModal"
import { useInvitationColumns } from "../../hooks/use-invitation-columns.hook.tsx"
import { useInvitations } from "../../hooks/use-invitations.hook.ts"
import { EInvitationStatus, type InvitationResponse } from "../../types/invitation.ts"
import { formatDate } from "../../utils/format-value.util.ts"

const { Title } = Typography

const STATUS_LABELS: Record<string, string> = {
  [EInvitationStatus.PENDING]: "Invited",
  [EInvitationStatus.ACCEPTED]: "Accepted",
  [EInvitationStatus.CANCELLED]: "Cancelled",
  [EInvitationStatus.EXPIRED]: "Expired",
}

const sentColumn = {
  title: "Sent",
  dataIndex: "createdAt",
  key: "createdAt",
  render: (value: string) => formatDate(value),
}

interface ClientInvitationsCardProps {
  accountUid: string
}

const ClientInvitationsCard = ({ accountUid }: ClientInvitationsCardProps) => {
  const { modal } = AntApp.useApp()
  const [pageCursors, setPageCursors] = useState<(string | undefined)[]>([undefined])
  const [pageIndex, setPageIndex] = useState(0)
  const [isSendInvitationModalOpen, setIsSendInvitationModalOpen] = useState(false)
  const [resendingEmail, setResendingEmail] = useState<string | null>(null)
  const [cancellingUid, setCancellingUid] = useState<string | null>(null)
  const [deletingUid, setDeletingUid] = useState<string | null>(null)

  const resetPagination = () => {
    setPageCursors([undefined])
    setPageIndex(0)
  }

  const {
    invitations,
    nextCursor,
    hasMore,
    isLoading,
    isFetching,
    sendInvitationMutation,
    resendInvitationMutation,
    cancelInvitationMutation,
    deleteInvitationMutation,
  } = useInvitations({
    currentCursor: pageCursors[pageIndex],
    accountUidFilter: accountUid,
    onCursorReset: resetPagination,
  })

  const handleNextPage = () => {
    if (!hasMore || !nextCursor) return
    setPageCursors((prev) => (pageIndex === prev.length - 1 ? [...prev, nextCursor] : prev))
    setPageIndex((index) => index + 1)
  }

  const handleSendInvitation = (
    email: string,
    roleUids: string[],
    targetAccountUid: string | undefined,
    redirectTo: string | undefined,
  ) => {
    sendInvitationMutation.mutate({ email, roleUids, accountUid: targetAccountUid, redirectTo })
    setIsSendInvitationModalOpen(false)
  }

  const handleResendInvitation = (email: string) => {
    setResendingEmail(email)
    resendInvitationMutation.mutate(email, {
      onSettled: () => setResendingEmail(null),
    })
  }

  const handleCancelInvitation = (uid: string) => {
    setCancellingUid(uid)
    cancelInvitationMutation.mutate(uid, {
      onSettled: () => setCancellingUid(null),
    })
  }

  const handleDeleteInvitation = (invitation: InvitationResponse) => {
    modal.confirm({
      title: "Delete invite",
      content: `Are you sure you want to permanently delete the invite for ${invitation.email}?`,
      okText: "Yes",
      okButtonProps: { danger: true },
      cancelText: "No",
      onOk: () => {
        setDeletingUid(invitation.uid)
        deleteInvitationMutation.mutate(invitation.uid, {
          onSettled: () => setDeletingUid(null),
        })
      },
    })
  }

  const invitationColumns = useInvitationColumns({
    accountUid,
    statusLabels: STATUS_LABELS,
    resendingEmail,
    cancellingUid,
    deletingUid,
    onResendInvitation: handleResendInvitation,
    onCancelInvitation: handleCancelInvitation,
    onDeleteInvitation: handleDeleteInvitation,
  })
  const columns = [...invitationColumns.slice(0, -1), sentColumn, ...invitationColumns.slice(-1)]

  return (
    <Card
      classNames={{ root: "client-section-card page-card", body: "page-card-body" }}
      title={
        <Title level={5} className="client-section-title">
          Invitations
        </Title>
      }
      extra={
        <Button icon={<InviteMember />} onClick={() => setIsSendInvitationModalOpen(true)}>
          Invite member
        </Button>
      }
    >
      <Table<InvitationResponse>
        dataSource={invitations}
        columns={columns}
        rowKey="uid"
        loading={isLoading || isFetching}
        scroll={{ x: "max-content" }}
        pagination={false}
        locale={{ emptyText: <Empty description="No invitations sent" /> }}
      />
      <div className="client-invitations-pagination">
        <Button
          type="text"
          icon={<LeftOutlined />}
          onClick={() => setPageIndex((index) => Math.max(index - 1, 0))}
          disabled={pageIndex === 0 || isFetching}
          aria-label="Previous page"
        />
        <Button
          type="text"
          icon={<RightOutlined />}
          onClick={handleNextPage}
          disabled={!hasMore || isFetching}
          aria-label="Next page"
        />
      </div>
      <SendInvitationModal
        open={isSendInvitationModalOpen}
        onCancel={() => setIsSendInvitationModalOpen(false)}
        onSend={handleSendInvitation}
        isLoading={sendInvitationMutation.isPending}
        accountUid={accountUid}
      />
    </Card>
  )
}

export default ClientInvitationsCard
