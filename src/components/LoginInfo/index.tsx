import { DownOutlined, ExclamationCircleOutlined, LogoutOutlined, RightOutlined, UserOutlined } from "@ant-design/icons"
import { Link } from "@tanstack/react-router"
import { Button, Divider, Dropdown } from "antd"
import type React from "react"
import { useState } from "react"

import "./styles.css"
import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { usePortalAuth } from "../../contexts/PortalAuthContext.tsx"
import UserAvatar from "../UserAvatar"

const ENTERPRISE_PLAN_CODE = "ENTERPRISE"

const useLoginInfo = () => {
  const { signOut, authUser } = usePortalAuth()
  const { user, billingState } = useUserPermissions()

  const givenName = authUser?.given_name || user.firstName || ""
  const familyName = authUser?.family_name || user.lastName || ""
  const balance = billingState?.balanceSnapshot

  return {
    signOut,
    givenName,
    familyName,
    email: authUser?.email ?? user.userEmail ?? "",
    accountName: user.accountName,
    roleName: user.topRole?.name,
    planName: billingState?.planName ?? "Pay As You Go",
    balance: typeof balance === "number" ? balance : 0,
    showFullName: Boolean(givenName) && Boolean(familyName),
    renewsOn: billingState?.planExpiryDate
      ? new Date(billingState.planExpiryDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })
      : null,
    isActive: billingState?.canPerformBillableOperations === true, // This status already takes into account the user's balance and plan restrictions
    showCredits: Boolean(billingState),
    isSpecialPlan: billingState?.planCode === "BETA" || billingState?.planCode === "TRIAL",
    isEnterprisePlan: billingState?.planCode?.toUpperCase() === ENTERPRISE_PLAN_CODE,
    isPaymentFailed: (user.lastPaymentStatus ?? "").toUpperCase() === "FAILED",
  }
}

const StatusText = ({ isActive }: { isActive: boolean }) => (
  <span className={isActive ? "login-info-status--active" : "login-info-status--inactive"}>
    {isActive ? "Active" : "Inactive"}
  </span>
)

const PaymentFailed = () => (
  <div className="login-info-payment-failed">
    <ExclamationCircleOutlined className="login-info-payment-failed-icon" />
    <span>Last payment failed</span>
  </div>
)

const LoginInfoPanel = () => {
  const info = useLoginInfo()

  return (
    <div className="login-info-popup">
      <div className="login-info-head">
        <UserAvatar name={info.showFullName ? `${info.givenName} ${info.familyName}` : info.email} />
        <div className="login-info-identity">
          {info.showFullName && <h2 className="login-info-name">{`${info.givenName} ${info.familyName}`}</h2>}
          <div className="login-info-email-row">{info.email}</div>
        </div>
      </div>
      <Divider className="login-info-divider" />
      <div className="login-info-account">{info.accountName}</div>
      {info.roleName && <div className="login-info-role">{info.roleName}</div>}
      <Divider className="login-info-divider" />
      <div className="login-info-plan">
        <span className="login-info-plan-main">
          <span className="login-info-label">Plan:</span>{" "}
          <span className={`login-info-plan-name${info.isSpecialPlan ? " login-info-plan-name--special" : ""}`}>
            {info.planName}
          </span>
        </span>
        {info.renewsOn && <span className="login-info-plan-renews">Renews {info.renewsOn}</span>}
      </div>
      {info.showCredits && (
        <div className="login-info-credits">
          {info.isEnterprisePlan ? (
            <StatusText isActive={info.isActive} />
          ) : (
            <>
              <span>
                <span className="login-info-label">Balance:</span>{" "}
                <span className="login-info-credits-amount">{info.balance}</span> credits
              </span>
              <span className="login-info-credits-sep">·</span>
              <StatusText isActive={info.isActive} />
            </>
          )}
        </div>
      )}
      {info.isPaymentFailed && <PaymentFailed />}
      <Button type="text" danger icon={<LogoutOutlined />} onClick={info.signOut} className="login-info-logout" block>
        Logout
      </Button>
    </div>
  )
}

export const LoginInfoMobile = ({ onNavigate }: { onNavigate?: () => void }) => {
  const info = useLoginInfo()
  const fullName = info.showFullName ? `${info.givenName} ${info.familyName}` : info.email

  return (
    <div className="login-info-mobile">
      <Link to="/user-profile" className="login-info-mobile-head" onClick={onNavigate}>
        <UserAvatar name={fullName} />
        <div className="login-info-mobile-identity">
          <div className="login-info-mobile-name">{fullName}</div>
          {info.showFullName && (
            <div className="login-info-mobile-email" title={info.email}>
              {info.email}
            </div>
          )}
        </div>
        <RightOutlined className="login-info-mobile-chevron" />
      </Link>
      <div className="login-info-mobile-org">
        <div className="login-info-mobile-account" title={info.accountName}>
          {info.accountName}
        </div>
        {info.roleName && <div className="login-info-mobile-role">{info.roleName}</div>}
      </div>
      <div className="login-info-mobile-plan">
        <div>
          <span className={`login-info-plan-name${info.isSpecialPlan ? " login-info-plan-name--special" : ""}`}>
            {info.planName}
          </span>
          {info.renewsOn && <span className="login-info-plan-renews"> · Renews {info.renewsOn}</span>}
        </div>
        {info.showCredits && (
          <div>
            {!info.isEnterprisePlan && (
              <>
                <span className="login-info-credits-amount">{info.balance}</span> credits ·{" "}
              </>
            )}
            <StatusText isActive={info.isActive} />
          </div>
        )}
        {info.isPaymentFailed && <PaymentFailed />}
      </div>
      <Button
        type="text"
        danger
        block
        icon={<LogoutOutlined />}
        onClick={info.signOut}
        className="login-info-mobile-logout"
      >
        Logout
      </Button>
    </div>
  )
}

const LoginInfo: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false)
  const { givenName, familyName, email, showFullName } = useLoginInfo()

  return (
    <div className="login-info">
      <Dropdown
        popupRender={() => <LoginInfoPanel />}
        trigger={["click"]}
        placement="bottomRight"
        open={isOpen}
        onOpenChange={setIsOpen}
      >
        <button type="button" className={`login-info-trigger${isOpen ? " login-info-trigger--open" : ""}`}>
          <UserOutlined className="login-info-trigger-user-icon" />
          <span className="login-info-trigger-user">{showFullName ? `${givenName} ${familyName}` : email}</span>
          <DownOutlined className="login-info-trigger-icon" />
        </button>
      </Dropdown>
    </div>
  )
}

export default LoginInfo
