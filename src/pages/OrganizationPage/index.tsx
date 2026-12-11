import { Outlet, useMatchRoute } from "@tanstack/react-router"

import { useAccessControl } from "../../hooks/use-access-control.hook.ts"
import OrganizationInfoCard from "./OrganizationInfoCard.tsx"
import "./styles.css"

const OrganizationPage = () => {
  const { canManageAccount } = useAccessControl()
  const matchRoute = useMatchRoute()
  const isMemberPage = Boolean(matchRoute({ to: "/organization/members/$uid" }))

  return (
    <div className="organization-page">
      {canManageAccount && !isMemberPage && <OrganizationInfoCard />}
      <Outlet />
    </div>
  )
}

export default OrganizationPage
