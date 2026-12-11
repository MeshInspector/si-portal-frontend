import { Button, Card, Col, Row, Tag, Typography } from "antd"
import { useCallback, useMemo, useState } from "react"

import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { BillingApiService } from "../../services"
import { PERMISSION_CODES } from "../../types/auth.ts"
import { TEST_TOPUP_TIERS, TOPUP_TIERS, type TopupTier } from "./billing.constants.ts"
import "./styles.css"

const { Title, Text } = Typography

const BillingCreditsPage = () => {
  const { notification } = useNotifications()
  const [loadingTierCode, setLoadingTierCode] = useState<string | null>(null)
  const { hasPermission } = useUserPermissions()

  const visibleTiers = useMemo(
    () => (hasPermission(PERMISSION_CODES.ROOT_ADMIN) ? [...TOPUP_TIERS, ...TEST_TOPUP_TIERS] : TOPUP_TIERS),
    [hasPermission],
  )

  const handleBuy = useCallback(
    async (tier: TopupTier) => {
      setLoadingTierCode(tier.code)
      try {
        window.location.href = await BillingApiService.checkoutTopUp(tier.code)
      } catch (error) {
        notification.error(error as Error, "Checkout failed")
        setLoadingTierCode(null)
      }
    },
    [notification],
  )

  return (
    <div className="billing-credits-page">
      <div className="billing-credits-content">
        <Title level={2} className="billing-credits-title">
          Buy credits
        </Title>
        <Text type="secondary" className="billing-credits-subtitle">
          One-time top-up — no subscription, no auto-renewal
        </Text>

        <Row gutter={[24, 24]} justify="center">
          {visibleTiers.map((tier) => (
            <Col key={tier.code} xs={24} sm={12} lg={8} xl={6}>
              <Card
                className="topup-card"
                title={
                  <div className="topup-card-header">
                    <Title level={4}>${tier.pay}</Title>
                    {tier.bonus > 0 ? <Tag color="gold">+{tier.bonus} bonus</Tag> : null}
                  </div>
                }
              >
                <div className="topup-price">{tier.totalCredits}</div>
                <Text type="secondary" className="topup-period">
                  credits total
                </Text>
                <ul className="topup-features">
                  <li>{tier.credits} base credits</li>
                  {tier.bonus > 0 ? <li>+{tier.bonus} bonus credits</li> : <li>No bonus at this tier</li>}
                  <li>${tier.effectivePerCredit.toFixed(2)} per credit</li>
                  <li>One-time charge</li>
                </ul>
                <Button
                  type="primary"
                  block
                  loading={loadingTierCode === tier.code}
                  disabled={loadingTierCode !== null && loadingTierCode !== tier.code}
                  onClick={() => handleBuy(tier)}
                >
                  Buy now
                </Button>
              </Card>
            </Col>
          ))}
        </Row>
      </div>
    </div>
  )
}

export default BillingCreditsPage
