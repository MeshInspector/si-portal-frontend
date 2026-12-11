import { CloseOutlined, DeleteOutlined, MoreOutlined, ReloadOutlined } from "@ant-design/icons"
import type { MenuProps } from "antd"
import { Button, Dropdown, Tag } from "antd"
import { useMemo } from "react"

import type { InvitationResponse } from "../types/invitation.ts"
import { EInvitationStatus } from "../types/invitation.ts"
import { useRoles } from "./use-roles.hook.ts"

interface UseInvitationColumnsParams {
  accountUid?: string
  statusLabels?: Record<string, string>
  resendingEmail: string | null
  cancellingUid: string | null
  deletingUid: string | null
  onResendInvitation: (email: string) => void
  onCancelInvitation: (uid: string) => void
  onDeleteInvitation: (invitation: InvitationResponse) => void
}

const STATUS_LABELS: Record<string, string> = {
  [EInvitationStatus.PENDING]: "Pending",
  [EInvitationStatus.ACCEPTED]: "Accepted",
  [EInvitationStatus.CANCELLED]: "Cancelled",
  [EInvitationStatus.EXPIRED]: "Expired",
}

const getInvitationStatusColor = (status: string): string => {
  switch (status) {
    case EInvitationStatus.PENDING:
      return "processing"
    case EInvitationStatus.ACCEPTED:
      return "success"
    case EInvitationStatus.CANCELLED:
      return "default"
    case EInvitationStatus.EXPIRED:
      return "error"
    default:
      return "default"
  }
}

export const useInvitationColumns = ({
  accountUid,
  statusLabels = STATUS_LABELS,
  resendingEmail,
  cancellingUid,
  deletingUid,
  onResendInvitation,
  onCancelInvitation,
  onDeleteInvitation,
}: UseInvitationColumnsParams) => {
  const { roles } = useRoles({ accountUid, includeDisabled: true })

  const roleNameByUid = useMemo(() => new Map(roles.map((role) => [role.uid, role.name])), [roles])

  return [
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
      ellipsis: true,
    },
    {
      title: "Roles",
      dataIndex: "roleUids",
      key: "roles",
      ellipsis: true,
      render: (_: unknown, record: InvitationResponse) =>
        record.roleUids?.map((uid) => roleNameByUid.get(uid) ?? uid).join(", ") || "-",
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status: string) => <Tag color={getInvitationStatusColor(status)}>{statusLabels[status] ?? status}</Tag>,
    },
    {
      title: "",
      key: "actions",
      dataIndex: "uid",
      align: "right" as const,
      render: (_: unknown, record: InvitationResponse) => {
        const isAccepted = record.status === EInvitationStatus.ACCEPTED
        const isCancelled = record.status === EInvitationStatus.CANCELLED
        const isExpired = record.status === EInvitationStatus.EXPIRED
        const isResending = resendingEmail === record.email
        const isCancelling = cancellingUid === record.uid
        const isDeleting = deletingUid === record.uid
        const isLoading = isResending || isCancelling || isDeleting

        const menuItems: MenuProps["items"] = [
          {
            key: "resend",
            label: "Resend invite",
            icon: <ReloadOutlined />,
            disabled: isLoading,
            onClick: () => onResendInvitation(record.email),
          },
          {
            key: "revoke",
            label: "Revoke invite",
            icon: <CloseOutlined />,
            danger: true,
            disabled: isLoading || isCancelled || isAccepted || isExpired,
            onClick: () => onCancelInvitation(record.uid),
          },
          {
            key: "delete",
            label: "Delete invite",
            icon: <DeleteOutlined />,
            danger: true,
            disabled: isLoading,
            onClick: () => onDeleteInvitation(record),
          },
        ]

        return (
          <Dropdown menu={{ items: menuItems }} trigger={["click"]} disabled={isLoading}>
            <Button type="text" icon={<MoreOutlined />} size="small" loading={isLoading} />
          </Dropdown>
        )
      },
    },
  ]
}
