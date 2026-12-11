import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Col, Row } from "antd"
import { useEffect } from "react"

import BalanceHistoryTable from "../../components/BalanceHistoryTable"
import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { BillingApiService } from "../../services"
import { PERMISSION_CODES } from "../../types/auth.ts"
import CurrentPlanCard from "./CurrentPlanCard.tsx"
import PaymentMethodCard from "./PaymentMethodCard.tsx"
import "./styles.css"

const DELAYED_REFETCH_CREDITS = 5000

const BillingPage = () => {
  const queryClient = useQueryClient()
  const { user, hasPermission } = useUserPermissions()
  const canViewHistory = hasPermission(PERMISSION_CODES.ACCOUNT_ADMIN)
  const isSubAccount = !!user.parentAccountUid

  const { data: profile, isLoading } = useQuery({
    queryKey: ["billing", "profile", "current"],
    queryFn: () => BillingApiService.getCurrentProfile(),
  })

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get("state") !== "succeeded") return

    const timer = setTimeout(() => {
      queryClient.refetchQueries({ queryKey: ["user-permissions"] })
      queryClient.refetchQueries({ queryKey: ["billing", "profile", "current"] })
    }, DELAYED_REFETCH_CREDITS)
    return () => clearTimeout(timer)
  }, [queryClient])

  return (
    <div className="billing-page">
      <div className="billing-content">
        {isSubAccount ? (
          <CurrentPlanCard profile={profile} isLoading={isLoading} readOnly />
        ) : (
          <Row gutter={[24, 24]}>
            <Col xs={24} md={16}>
              <CurrentPlanCard profile={profile} isLoading={isLoading} />
            </Col>
            <Col xs={24} md={8}>
              <PaymentMethodCard profile={profile} />
            </Col>
          </Row>
        )}
        {canViewHistory ? <BalanceHistoryTable /> : null}
      </div>
    </div>
  )
}

export default BillingPage
