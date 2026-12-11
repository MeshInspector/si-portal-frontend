import { ClockCircleOutlined } from "@ant-design/icons"
import { Alert, Button } from "antd"
import { useEffect, useState } from "react"

import { getMsUntilExpiry, getSessionStatus, type SessionStatus, updateLastSeen } from "../../utils/session.util.ts"
import "./styles.css"
import { usePortalAuth } from "../../contexts/PortalAuthContext.tsx"

const CHECK_INTERVAL_MS = 30_000

const formatMinutesLeft = (ms: number): string => {
  const totalMinutes = Math.ceil(ms / 60_000)
  if (totalMinutes <= 1) return "less than a minute"
  return `${totalMinutes} minutes`
}

const SessionExpiryBanner = () => {
  const { signOut } = usePortalAuth()
  const [status, setStatus] = useState<SessionStatus>(() => getSessionStatus())
  const [msLeft, setMsLeft] = useState<number>(() => getMsUntilExpiry())

  useEffect(() => {
    const tick = () => {
      updateLastSeen()
      const nextStatus = getSessionStatus()
      setStatus(nextStatus)
      setMsLeft(getMsUntilExpiry())
      if (nextStatus === "expired") {
        signOut().catch((error) => console.error("Unexpected error in session expiry", error))
      }
    }
    tick()
    const id = setInterval(tick, CHECK_INTERVAL_MS)
    return () => clearInterval(id)
  }, [signOut])

  // .outlet-header / .sidebar / .navbar-ghost read --session-banner-height to reserve space for the banner.
  useEffect(() => {
    if (status === "expiring-soon") {
      document.documentElement.style.setProperty("--session-banner-height", "44px")
      return () => {
        document.documentElement.style.removeProperty("--session-banner-height")
      }
    }
  }, [status])

  if (status !== "expiring-soon") return null

  return (
    <Alert
      type="warning"
      showIcon
      icon={<ClockCircleOutlined />}
      className="session-expiry-banner"
      title={`Your session expires in ${formatMinutesLeft(msLeft)}. Save your work and sign in again to continue.`}
      action={
        <Button size="small" type="primary" onClick={signOut}>
          Sign in again
        </Button>
      }
      role="alert"
      aria-live="polite"
    />
  )
}

export default SessionExpiryBanner
