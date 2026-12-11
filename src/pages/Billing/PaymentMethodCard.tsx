import { SettingOutlined } from "@ant-design/icons"
import { useMutation } from "@tanstack/react-query"
import { Button, Card, Typography } from "antd"

import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { BillingApiService } from "../../services"
import { PERMISSION_CODES } from "../../types/auth.ts"
import type { BillingProfile } from "../../types/billing.ts"

const { Title, Text } = Typography

interface PaymentMethodCardProps {
  profile: BillingProfile | null | undefined
}

const PaymentMethodCard = ({ profile }: PaymentMethodCardProps) => {
  const { hasPermission } = useUserPermissions()
  const { notification } = useNotifications()
  const isAccountAdmin = hasPermission(PERMISSION_CODES.ACCOUNT_ADMIN)

  const billingPortalLinkMutation = useMutation({
    mutationFn: () => BillingApiService.getBillingPortalLink(),
    onSuccess: (portalUrl) => {
      window.open(portalUrl, "_blank", "noopener,noreferrer")
    },
    onError: (error: Error) => {
      notification.error(error, "Failed to open billing portal")
    },
  })

  return (
    <Card className="billing-summary-card" title={<Title level={5}>Payment method</Title>}>
      <Text type="secondary" className="billing-payment-description">
        Cards, billing details, and invoices are managed in our secure billing portal.
      </Text>
      {isAccountAdmin ? (
        <div className="billing-payment-actions">
          <Button
            color="primary"
            variant="outlined"
            icon={<SettingOutlined />}
            onClick={() => billingPortalLinkMutation.mutate()}
            loading={billingPortalLinkMutation.isPending}
            disabled={!profile?.chargebeeCustomerId}
          >
            Manage card
          </Button>
        </div>
      ) : null}
    </Card>
  )
}

export default PaymentMethodCard
