import { useQuery } from "@tanstack/react-query"
import type React from "react"
import { createContext, useContext, useMemo } from "react"
import { UmsApiService } from "../services"
import type { BillingState, UserEffectivePermissions, UserPermission, UserRole } from "../types/auth.ts"

type AuthPermissionsContextValue = {
  user: {
    userUid: string
    userEmail: string
    firstName: string | null
    lastName: string | null
    disabled: boolean
    username: string
    accountUid: string
    accountName: string
    topRole?: UserRole | null
    lastPaymentStatus?: string | null
    parentAccountUid?: string | null
    parentAccountName?: string | null
  }
  permissions?: UserPermission[]
  billingState?: BillingState | null
  isLoading: boolean
  isFetching: boolean
  isFetched: boolean
  error: Error | null
  hasPermission: (permissionCode: string) => boolean
  hasPermissions: (...permissionCodes: string[]) => boolean
}
const EMPTY_USER_PERMISSIONS: UserEffectivePermissions = {
  permissions: [],
  userUid: "",
  userEmail: "",
  firstName: null,
  lastName: null,
  disabled: false,
  username: "",
  accountUid: "",
  accountName: "",
  billingState: null,
  topRole: null,
}
const AuthPermissionsContext = createContext<AuthPermissionsContextValue | undefined>(undefined)

export const AuthPermissionsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    data: userPermissionsResponse,
    isLoading,
    error,
    isFetching,
    isFetched,
  } = useQuery<UserEffectivePermissions>({
    queryKey: ["user-permissions"],
    queryFn: () => UmsApiService.getUserPermissions(),
  })
  const { permissions, billingState, ...userData } = userPermissionsResponse ?? EMPTY_USER_PERMISSIONS
  const value = useMemo<AuthPermissionsContextValue>(
    () => ({
      user: userData,
      permissions: permissions,
      billingState: billingState,
      isLoading,
      isFetching,
      isFetched,
      error,
      hasPermission: (permissionCode: string) =>
        permissions?.some((perm) => perm.permissionCode === permissionCode) ?? false,
      hasPermissions: (...permissionCodes: string[]) =>
        !!permissions?.some((perm) => permissionCodes.includes(perm.permissionCode as string)),
    }),
    // biome-ignore lint/correctness/useExhaustiveDependencies: tanstack-query already memorizes userPermissionsResponse
    [userData, permissions, billingState, isLoading, isFetching, error, isFetched],
  )

  return <AuthPermissionsContext.Provider value={value}>{children}</AuthPermissionsContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useUserPermissions = () => {
  const ctx = useContext(AuthPermissionsContext)
  if (!ctx) throw new Error("useUserPermissions must be used within AuthPermissionsProvider")
  return ctx
}
