import { useQuery } from "@tanstack/react-query"
import { Button, Card, Col, Row, Tag, Typography } from "antd"
import cn from "classnames"
import { useCallback, useMemo, useState } from "react"

import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { BillingApiService } from "../../services"
import { PERMISSION_CODES } from "../../types/auth.ts"
import {
  ALIGNER_OPERATION_CODE,
  BILLING_PLANS,
  type BillingPlan,
  SALES_CONTACT_URL,
  TEST_BILLING_PLANS,
} from "./billing.constants.ts"
import "./styles.css"

const { Title, Text } = Typography

const BillingPlansPage = () => {
  const { notification } = useNotifications()
  const [loadingPlanCode, setLoadingPlanCode] = useState<string | null>(null)
  const { hasPermission } = useUserPermissions()

  const { data: profile } = useQuery({
    queryKey: ["billing", "profile", "current"],
    queryFn: () => BillingApiService.getCurrentProfile(),
  })

  const { data: operationPrices } = useQuery({
    queryKey: ["billing", "operation-prices", "current"],
    queryFn: BillingApiService.getCurrentOperationPrices,
  })

  const currentPlanCode = profile?.currentPlanCode ?? null
  const alignerPrice = Number(
    operationPrices?.items.find((item) => item.operationCode === ALIGNER_OPERATION_CODE)?.effectiveCreditsCost ?? 0,
  )

  const planAnchor = (plan: BillingPlan) => {
    if (plan.anchor) return plan.anchor
    if (alignerPrice <= 0) return null
    return `≈ ${Math.floor(plan.creditsPerMonth / alignerPrice)} aligner cases — or any mix of retainers & night guards`
  }

  const visiblePlans = useMemo(
    () => (hasPermission(PERMISSION_CODES.ROOT_ADMIN) ? [...BILLING_PLANS, ...TEST_BILLING_PLANS] : BILLING_PLANS),
    [hasPermission],
  )

  const handleSubscribe = useCallback(
    async (plan: BillingPlan) => {
      setLoadingPlanCode(plan.code)
      try {
        window.location.href = await BillingApiService.checkoutPlan(plan.code)
      } catch (error) {
        notification.error(error as Error, "Checkout failed")
        setLoadingPlanCode(null)
      }
    },
    [notification],
  )

  return (
    <div className="billing-plans-page">
      <div className="billing-plans-content">
        <Title level={2} className="billing-plans-title">
          Choose a subscription plan
        </Title>
        <Text type="secondary" className="billing-plans-subtitle">
          Subscribe monthly and save vs pay-as-you-go pricing
        </Text>

        <Row gutter={[24, 24]} justify="center">
          {visiblePlans.map((plan) => {
            const isCurrent = plan.code === currentPlanCode
            const anchor = planAnchor(plan)
            return (
              <Col key={plan.code} xs={24} sm={12} lg={8} xl={6}>
                <Card
                  className={cn("plan-card", { "plan-card--current": isCurrent })}
                  title={
                    <div className="plan-card-header">
                      <Title level={4}>{plan.name}</Title>
                      <Tag color="green">Save {plan.discount}</Tag>
                    </div>
                  }
                >
                  <div className="plan-price">${plan.monthlyFee}</div>
                  <Text type="secondary" className="plan-period">
                    per month
                  </Text>
                  <ul className="plan-features">
                    <li>{plan.creditsPerMonth} credits / month</li>
                    {anchor ? <li>{anchor}</li> : null}
                    <li>{plan.discount} cheaper than pay-as-you-go</li>
                    <li>Cancel anytime</li>
                  </ul>
                  <Button
                    type="primary"
                    block
                    loading={loadingPlanCode === plan.code}
                    disabled={isCurrent || (loadingPlanCode !== null && loadingPlanCode !== plan.code)}
                    onClick={() => handleSubscribe(plan)}
                  >
                    {isCurrent ? "Current plan" : "Subscribe"}
                  </Button>
                </Card>
              </Col>
            )
          })}
          <Col xs={24} sm={12} lg={8} xl={6}>
            <Card
              className="plan-card plan-card--enterprise"
              title={
                <div className="plan-card-header">
                  <Title level={4}>Enterprise</Title>
                  <Tag color="purple">Custom</Tag>
                </div>
              }
            >
              <div className="plan-price">Contact us</div>
              <Text type="secondary" className="plan-period">
                tailored to your volume
              </Text>
              <ul className="plan-features">
                <li>Custom credit volume</li>
                <li>Volume-based discounts</li>
                <li>Dedicated support</li>
                <li>Custom contract terms</li>
              </ul>
              <Button type="primary" block href={SALES_CONTACT_URL}>
                Contact sales
              </Button>
            </Card>
          </Col>
        </Row>
      </div>
    </div>
  )
}

export default BillingPlansPage
