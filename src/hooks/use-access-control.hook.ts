import { useMemo } from "react"
import { useUserPermissions } from "../contexts/AuthPermissionsContext.tsx"
import { PERMISSION_CODES } from "../types/auth.ts"

const {
  ROOT_ADMIN,
  ACCOUNT_ADMIN,
  ACCOUNT_OWNER,
  MANAGE_EXTERNAL_IDP,
  MANAGE_SUB_ACCOUNTS,
  MANAGE_WEBHOOK_CONFIGURATIONS,
  MANAGE_REGIONS,
} = PERMISSION_CODES

interface AccessControl {
  canManageAccount: boolean
  canManageExternalIdp: boolean
  canManageBilling: boolean
  canManageClients: boolean
  canManageWebhookConfigurations: boolean
  canManageRegions: boolean
}

export const useAccessControl = () => {
  const { hasPermissions, hasPermission } = useUserPermissions()

  return useMemo<AccessControl>(() => {
    const canManageAccount = hasPermissions(ROOT_ADMIN, ACCOUNT_ADMIN)
    return {
      canManageAccount,
      canManageExternalIdp: hasPermission(MANAGE_EXTERNAL_IDP),
      canManageBilling: hasPermission(ACCOUNT_OWNER),
      canManageClients: hasPermission(MANAGE_SUB_ACCOUNTS),
      canManageWebhookConfigurations: canManageAccount && hasPermission(MANAGE_WEBHOOK_CONFIGURATIONS),
      canManageRegions: hasPermission(ROOT_ADMIN) || (hasPermission(ACCOUNT_ADMIN) && hasPermission(MANAGE_REGIONS)),
    }
  }, [hasPermissions, hasPermission])
}
