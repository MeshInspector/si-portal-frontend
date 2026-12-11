import type React from "react"
import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"

type RequirePermissionProps = {
  permissions: string[]
  children: React.ReactNode
}

const RequirePermission: React.FC<RequirePermissionProps> = ({ permissions, children }) => {
  const { hasPermission } = useUserPermissions()

  const hasAnyPermission = permissions.some((permission) => hasPermission(permission))

  if (!hasAnyPermission) {
    return null
  }

  return <>{children}</>
}

export default RequirePermission
