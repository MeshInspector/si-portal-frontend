import { LeftOutlined, RightOutlined } from "@ant-design/icons"
import { App as AntApp, Button, Empty, Grid, Select, Table } from "antd"
import { useState } from "react"

import "./styles.css"
import InviteMember from "../../components/icons/InviteMember.tsx"
import SendInvitationModal from "../../components/SendInvitationModal"
import TableSkeleton from "../../components/TableSkeleton/TableSkeleton.tsx"
import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { useAccounts } from "../../hooks/use-accounts.hook.ts"
import { useInvitationColumns } from "../../hooks/use-invitation-columns.hook.tsx"
import { useInvitations } from "../../hooks/use-invitations.hook.ts"
import { PERMISSION_CODES } from "../../types/auth.ts"
import { DEBOUNCE_MIN_LENGTH } from "../../types/constants.ts"
import type { InvitationResponse } from "../../types/invitation.ts"
import { MOBILE_CARDS_TABLE_CLASS, withMobileLabels } from "../../utils/mobile-table.util.ts"
import OrganizationTabsCard from "../OrganizationPage/OrganizationTabsCard.tsx"

const InvitesListPage = () => {
  const { modal } = AntApp.useApp()
  const screens = Grid.useBreakpoint()
  const isMobile = screens.md === false
  const [pageCursors, setPageCursors] = useState<(string | undefined)[]>([undefined])
  const [pageIndex, setPageIndex] = useState(0)
  const [isSendInvitationModalOpen, setIsSendInvitationModalOpen] = useState(false)
  const [resendingEmail, setResendingEmail] = useState<string | null>(null)
  const [cancellingUid, setCancellingUid] = useState<string | null>(null)
  const [deletingUid, setDeletingUid] = useState<string | null>(null)
  const [accountUidFilter, setAccountUidFilter] = useState<string | undefined>(undefined)

  const currentCursor = pageCursors[pageIndex]

  const { hasPermission } = useUserPermissions()
  const isRootAdmin = hasPermission(PERMISSION_CODES.ROOT_ADMIN)

  const {
    accounts,
    isLoading: isSearchingAccounts,
    accountSearchTerm,
    setAccountSearchTerm,
    debouncedAccountTerm,
  } = useAccounts({ enabled: isRootAdmin })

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
    currentCursor,
    accountUidFilter,
    onCursorReset: resetPagination,
  })

  const handlePrevPage = () => {
    if (pageIndex === 0) return
    setPageIndex((index) => index - 1)
  }

  const handleNextPage = () => {
    if (!hasMore || !nextCursor) return
    setPageCursors((prev) => (pageIndex === prev.length - 1 ? [...prev, nextCursor] : prev))
    setPageIndex((index) => index + 1)
  }

  const handleOpenSendInvitationModal = () => {
    setIsSendInvitationModalOpen(true)
  }

  const handleCloseSendInvitationModal = () => {
    setIsSendInvitationModalOpen(false)
  }

  const handleSendInvitation = (
    email: string,
    roleUids: string[],
    accountUid: string | undefined,
    redirectTo: string | undefined,
  ) => {
    sendInvitationMutation.mutate({ email, roleUids, accountUid, redirectTo })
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

  const handleAccountFilterChange = (value?: string) => {
    setAccountUidFilter(value)
    resetPagination()
  }

  const columns = useInvitationColumns({
    resendingEmail,
    cancellingUid,
    deletingUid,
    onResendInvitation: handleResendInvitation,
    onCancelInvitation: handleCancelInvitation,
    onDeleteInvitation: handleDeleteInvitation,
  })

  return (
    <>
      <OrganizationTabsCard
        extra={
          isRootAdmin && (
            <Select
              className="invitations-account-filter"
              placeholder="Filter by account"
              allowClear
              value={accountUidFilter}
              onChange={handleAccountFilterChange}
              showSearch={{
                filterOption: false,
                searchValue: accountSearchTerm,
                onSearch: (value) => setAccountSearchTerm(value),
              }}
              notFoundContent={
                debouncedAccountTerm.length < DEBOUNCE_MIN_LENGTH
                  ? `Type at least ${DEBOUNCE_MIN_LENGTH} characters to search`
                  : undefined
              }
              loading={isSearchingAccounts}
              options={accounts.map((account) => ({ value: account.uid, label: account.accountName }))}
            />
          )
        }
        action={
          <Button
            icon={<InviteMember />}
            onClick={handleOpenSendInvitationModal}
            size={isMobile ? "large" : undefined}
            aria-label="Invite member"
          >
            {isMobile ? null : "Invite member"}
          </Button>
        }
      >
        {isLoading && invitations.length === 0 ? (
          <TableSkeleton columns={columns} />
        ) : (
          <>
            <Table<InvitationResponse>
              dataSource={invitations}
              columns={withMobileLabels(columns)}
              rowKey="uid"
              scroll={{ x: "max-content" }}
              locale={{
                emptyText: <Empty description="No invitations found" />,
              }}
              className={`invitations-table ${MOBILE_CARDS_TABLE_CLASS}`}
              pagination={false}
            />
            <div className="invitations-pagination">
              <Button
                type="text"
                icon={<LeftOutlined />}
                onClick={handlePrevPage}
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
          </>
        )}
      </OrganizationTabsCard>
      <SendInvitationModal
        open={isSendInvitationModalOpen}
        onCancel={handleCloseSendInvitationModal}
        onSend={handleSendInvitation}
        isLoading={sendInvitationMutation.isPending}
      />
    </>
  )
}

export default InvitesListPage
