import { useQuery } from "@tanstack/react-query"
import { useLoaderData } from "@tanstack/react-router"
import { Button, Card, Descriptions, Empty, Tag, Typography } from "antd"
import { useState } from "react"

import "./styles.css"
import BalanceHistoryTable from "../../components/BalanceHistoryTable"
import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { BillingApiService } from "../../services"
import { PERMISSION_CODES } from "../../types/auth.ts"
import { formatDate } from "../../utils/format-value.util.ts"
import AdjustBalanceModal, { SUB_ACCOUNT_MAX_BALANCE } from "./AdjustBalanceModal.tsx"
import ClientInvitationsCard from "./ClientInvitationsCard.tsx"
import ClientUsersCard from "./ClientUsersCard.tsx"

const { Title } = Typography

const statusColor = (status: string | null | undefined) => {
  const normalized = (status ?? "").toUpperCase()
  if (normalized === "ACTIVE") return "green"
  if (normalized === "TRIAL" || normalized === "BETA") return "orange"
  if (normalized === "CANCELLED" || normalized === "BLOCKED" || normalized === "INACTIVE") return "red"
  return "default"
}

const ClientPage = () => {
  const account = useLoaderData({ from: "/clients/$accountUid" })
  const billingState = account.billingState
  const { hasPermission } = useUserPermissions()
  const isRootAdmin = hasPermission(PERMISSION_CODES.ROOT_ADMIN)
  const [isAdjustBalanceOpen, setIsAdjustBalanceOpen] = useState(false)

  const { data: profile } = useQuery({
    queryKey: ["billing", "profile", account.uid],
    queryFn: () => BillingApiService.getProfile(account.uid),
    enabled: !!billingState,
  })
  const currentBalance = Number(profile?.currentBalance ?? billingState?.balanceSnapshot ?? 0)

  return (
    <div className="client-page">
      <Card
        classNames={{ root: "client-billing-card page-card", body: "page-card-body" }}
        title={
          <Title level={3} className="page-card-title">
            {account.accountName}
            {account.disabled ? <Tag color="red">Disabled</Tag> : null}
          </Title>
        }
        extra={billingState ? <Button onClick={() => setIsAdjustBalanceOpen(true)}>Adjust balance</Button> : null}
      >
        {billingState ? (
          <Descriptions column={{ xs: 1, sm: 2, lg: 3 }} title="Billing Profile">
            <Descriptions.Item label="Balance">
              <span className="client-balance-amount">{currentBalance.toFixed(0)} credits</span>
            </Descriptions.Item>
            <Descriptions.Item label="Plan">{billingState.planName}</Descriptions.Item>
            <Descriptions.Item label="Plan status">
              <Tag color={statusColor(billingState.billingPlanStatus)}>{billingState.billingPlanStatus}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Access">
              <Tag color={statusColor(billingState.accessStatus)}>{billingState.accessStatus}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Renews on">{formatDate(billingState.planExpiryDate, "—")}</Descriptions.Item>
            <Descriptions.Item label="Billable operations">
              {billingState.canPerformBillableOperations ? "Allowed" : "Blocked"}
            </Descriptions.Item>
          </Descriptions>
        ) : (
          <Empty description="Billing profile is not set up yet" />
        )}
      </Card>
      <ClientUsersCard accountUid={account.uid} />
      <ClientInvitationsCard accountUid={account.uid} />
      <BalanceHistoryTable accountUid={account.uid} />
      <AdjustBalanceModal
        open={isAdjustBalanceOpen}
        accountUid={account.uid}
        currentBalance={currentBalance}
        maxBalance={isRootAdmin ? undefined : SUB_ACCOUNT_MAX_BALANCE}
        onClose={() => setIsAdjustBalanceOpen(false)}
      />
    </div>
  )
}

export default ClientPage
