import { QuestionCircleOutlined, ThunderboltOutlined } from "@ant-design/icons"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { Alert, Button, Card, Popconfirm, Skeleton, Tag, Typography } from "antd"
import { useState } from "react"

import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { BillingApiService } from "../../services"
import { PERMISSION_CODES } from "../../types/auth.ts"
import type { BillingProfile } from "../../types/billing.ts"
import { findPlanByCode, PAY_AS_YOU_GO_LABEL } from "./billing.constants.ts"
import ProductPricingModal from "./ProductPricingModal.tsx"

const { Text, Title } = Typography

const statusColor = (status: string | null | undefined): string => {
  const normalized = (status ?? "").toUpperCase()
  if (normalized === "ACTIVE") return "green"
  if (normalized === "BETA" || normalized === "TRIAL") return "orange"
  if (normalized === "CANCELLED" || normalized === "BLOCKED") return "red"
  return "default"
}

const formatRenewsOn = (iso: string | null | undefined): string | null => {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

const formatShortDate = (iso: string | null | undefined): string | null => {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

interface CurrentPlanCardProps {
  profile: BillingProfile | null | undefined
  isLoading: boolean
  readOnly?: boolean
}

const CurrentPlanCard = ({ profile, isLoading, readOnly = false }: CurrentPlanCardProps) => {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { billingState, hasPermission } = useUserPermissions()
  const { notification } = useNotifications()
  const isAccountAdmin = hasPermission(PERMISSION_CODES.ACCOUNT_ADMIN)
  const [isPricingOpen, setIsPricingOpen] = useState(false)

  const cancelPlanMutation = useMutation({
    mutationFn: () => BillingApiService.cancelPlan(),
    onSuccess: () => {
      notification.success("Plan cancelled")
      queryClient.refetchQueries({ queryKey: ["user-permissions"] })
      queryClient.refetchQueries({ queryKey: ["billing", "profile", "current"] })
    },
    onError: (error: Error) => {
      notification.error(error, "Failed to cancel plan")
    },
  })

  const planCode = profile?.currentPlanCode ?? null
  const matchedPlan = findPlanByCode(planCode)
  const planLabel = billingState?.planName ?? PAY_AS_YOU_GO_LABEL
  const balance = profile ? Number(profile.currentBalance) : null
  const renewsOn = formatRenewsOn(billingState?.planExpiryDate)
  const renewsLine = renewsOn
    ? matchedPlan
      ? `Renews with +${matchedPlan.creditsPerMonth} credits on ${renewsOn}`
      : `Renews on ${renewsOn}`
    : null
  const planTypeLabel = renewsOn ? "Monthly" : "On-Demand"
  const isPaymentFailed = (profile?.lastPaymentStatus ?? "").toUpperCase() === "FAILED"
  const renewsShort = formatShortDate(billingState?.planExpiryDate)
  const cancelDescription = renewsOn
    ? `Your Monthly plan will end on ${renewsOn}. After that you move to Pay as you go. Extra credits you purchased stay with you. Subscription credits expire on ${renewsShort ?? renewsOn}.`
    : "Are you sure you want to cancel your subscription plan?"

  return (
    <Card
      className="billing-summary-card"
      title={<Title level={5}>Current plan</Title>}
      extra={
        <Tag color={renewsOn ? "blue" : "purple"} className="billing-plan-type-tag">
          {planTypeLabel}
        </Tag>
      }
    >
      {isLoading ? (
        <Skeleton active paragraph={{ rows: 3 }} />
      ) : (
        <>
          <div className="billing-balance-amount">{balance !== null ? `${balance.toFixed(0)} credits` : "—"}</div>
          <div className="billing-plan-meta">
            <div className="billing-plan-status-row">
              <Text strong className="billing-plan-name">
                {planLabel}
              </Text>
              {profile?.currentPlanStatus ? (
                <Tag color={statusColor(profile.currentPlanStatus)} className="billing-plan-status-tag">
                  {profile.currentPlanStatus}
                </Tag>
              ) : null}
            </div>
            {renewsLine ? <Text type="secondary">{renewsLine}</Text> : null}
            {isPaymentFailed && !readOnly ? (
              <Alert
                type="error"
                showIcon
                className="billing-payment-failed-alert"
                title="Your last payment didn't go through"
                description="No worries — your credits are safe. Please update your card details or retry the payment to keep your plan active."
              />
            ) : null}
          </div>
          {readOnly ? null : (
            <>
              <div className="billing-plan-actions">
                {isAccountAdmin ? (
                  <Popconfirm
                    title="Cancel plan"
                    description={<div style={{ maxWidth: 280 }}>{cancelDescription}</div>}
                    onConfirm={() => cancelPlanMutation.mutate()}
                    okText="Cancel plan"
                    cancelText="Keep plan"
                    okButtonProps={{ danger: true }}
                    disabled={!renewsOn}
                  >
                    <Button
                      color="danger"
                      variant="outlined"
                      disabled={!renewsOn}
                      loading={cancelPlanMutation.isPending}
                    >
                      Cancel plan
                    </Button>
                  </Popconfirm>
                ) : null}
                <div className="billing-plan-actions-right">
                  <Button
                    color="primary"
                    variant="outlined"
                    icon={<QuestionCircleOutlined />}
                    onClick={() => setIsPricingOpen(true)}
                  >
                    Price per product
                  </Button>
                  <Button color="primary" variant="outlined" onClick={() => navigate({ to: "/billing/plans" })}>
                    Change plan
                  </Button>
                  <Button
                    color="primary"
                    variant="solid"
                    icon={<ThunderboltOutlined />}
                    onClick={() => navigate({ to: "/billing/credits" })}
                  >
                    Buy credits
                  </Button>
                </div>
              </div>
              <ProductPricingModal open={isPricingOpen} onClose={() => setIsPricingOpen(false)} />
            </>
          )}
        </>
      )}
    </Card>
  )
}

export default CurrentPlanCard
