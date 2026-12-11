import { signOut as amplifySignOut } from "aws-amplify/auth"
import { cognitoUserPoolsTokenProvider } from "aws-amplify/auth/cognito"
import Cookies from "js-cookie"
import type { User } from "oidc-client-ts"
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react"
import { useAuth } from "react-oidc-context"

import { isKeycloak } from "../auth/provider.ts"
import type { AuthUser } from "../types/auth.ts"
import { clearSessionStart, getSessionStartAt, markSessionStart } from "../utils/session.util.ts"

const cognitoClientId = import.meta.env.VITE_COGNITO_USER_POOL_CLIENT_ID
const cognitoDomain = import.meta.env.VITE_COGNITO_DOMAIN
const loginPageUrl = import.meta.env.VITE_LOGIN_PAGE_URL
const upperDomain = import.meta.env.VITE_UPPER_DOMAIN_NAME
const isLocalHost = location.host.includes("local.portal.io") || location.host.includes("localhost")

const decodeJwtPayload = <T = Record<string, unknown>>(token: string | undefined): T | null => {
  if (!token) return null
  try {
    const segment = token.split(".")[1]
    if (!segment) return null
    return JSON.parse(atob(segment)) as T
  } catch (error) {
    console.error("Failed to decode JWT payload:", error)
    return null
  }
}

const setCookie = (key: string, value: string, expires: number) => {
  Cookies.set(key, value, {
    domain: upperDomain ? `.${upperDomain}` : undefined,
    path: "/",
    secure: true,
    expires: expires / (24 * 60 * 60),
  })
}

const setCookies = (user: User) => {
  const payload = decodeJwtPayload<{ sub?: string }>(user.id_token)
  const userSub = payload?.sub
  if (!userSub) {
    console.error("Failed to setCookies: id_token has no sub claim")
    return
  }

  const cookiePrefix = `CognitoIdentityServiceProvider.${cognitoClientId}.${userSub}`

  if (user.access_token) {
    setCookie(`${cookiePrefix}.accessToken`, user.access_token.toString(), 600)
  }
  if (user.refresh_token) {
    setCookie(`${cookiePrefix}.refreshToken`, user.refresh_token.toString(), 30 * 24 * 3600)
  }
  if (user.id_token) {
    setCookie(`${cookiePrefix}.idToken`, user.id_token.toString(), 3600)
  }
  setCookie(`CognitoIdentityServiceProvider.${cognitoClientId}.LastAuthUser`, userSub, 3600)
  setCookie(`${cookiePrefix}.clockDrift`, "0", 30 * 24 * 3600)
}

const authTimeToDate = (authTime: unknown): Date | undefined => {
  if (typeof authTime !== "number" || !Number.isFinite(authTime)) return undefined
  return new Date(authTime * 1000)
}

const invitationSigninArgs = () => {
  const params = new URLSearchParams(window.location.search)
  const accountUid = params.get("accountUid")?.trim()
  const invitedEmail = params.get("email")?.trim()
  return {
    ...(accountUid ? { extraQueryParams: { accountUid }, prompt: "create" } : {}),
    ...(invitedEmail ? { login_hint: invitedEmail } : {}),
  }
}

interface PortalAuthValue {
  signOut: () => Promise<void>
  authUser: AuthUser | null
}

const PortalAuthContext = createContext<PortalAuthValue | null>(null)

export const PortalAuthProvider = ({ children }: { children: ReactNode }) => {
  const auth = useAuth()
  const [authUser, setAuthUser] = useState<AuthUser | null>(null)
  const signOutInProgress = useRef(false)
  const authRef = useRef(auth)
  authRef.current = auth

  useEffect(() => {
    if (isKeycloak) {
      setAuthUser(auth.isAuthenticated && auth.user ? decodeJwtPayload<AuthUser>(auth.user.id_token) : null)
      return
    }

    let cancelled = false
    if (isLocalHost && !auth.isAuthenticated) {
      setAuthUser(null)
      return
    }
    const fetchUserInfo = async () => {
      try {
        const tokens = await cognitoUserPoolsTokenProvider.getTokens()
        const idToken = tokens?.idToken?.toString()
        if (!idToken) {
          if (!cancelled) setAuthUser(null)
          return
        }
        const parsedUser = decodeJwtPayload<AuthUser>(idToken)
        if (!cancelled) setAuthUser(parsedUser)
      } catch (error) {
        console.error("Error fetching user info:", error)
        if (!cancelled) setAuthUser(null)
      }
    }
    fetchUserInfo()
    return () => {
      cancelled = true
    }
  }, [auth.isAuthenticated, auth.user])

  useEffect(() => {
    if (isKeycloak) return
    if (auth.isAuthenticated && isLocalHost && auth.user) {
      try {
        setCookies(auth.user)
      } catch (error) {
        console.error("Error saving tokens to cookies:", error)
      }
    }
  }, [auth.isAuthenticated, auth.user])

  useEffect(() => {
    if (auth.isAuthenticated && !getSessionStartAt()) {
      const startAt = authTimeToDate(auth.user?.profile?.auth_time)
      markSessionStart(startAt)
    }
  }, [auth.isAuthenticated, auth.user])

  useEffect(() => {
    if (!isKeycloak && !isLocalHost) return
    if (signOutInProgress.current) return
    if (auth.error) {
      console.error("OIDC auth error:", auth.error)
      return
    }
    if (!auth.isLoading && !auth.isAuthenticated) {
      authRef.current
        .signinRedirect({
          ...(isKeycloak ? invitationSigninArgs() : {}),
          state: { returnTo: window.location.pathname + window.location.search },
        })
        .catch((error) => console.error("Error starting sign-in:", error))
    }
  }, [auth.isAuthenticated, auth.isLoading, auth.error])

  useEffect(() => {
    if (isKeycloak || isLocalHost) return
    if (signOutInProgress.current) return
    const makeAuth = async () => {
      const tokens = await cognitoUserPoolsTokenProvider.getTokens()
      if (!tokens) {
        if (!loginPageUrl) {
          console.error("VITE_LOGIN_PAGE_URL is not configured")
          return
        }
        const state = btoa(JSON.stringify({ requestedUri: window.location.href }))
        const queryParams = new URLSearchParams({ state })
        window.location.assign(`${loginPageUrl}?${queryParams.toString()}`)
        return
      }
      if (!getSessionStartAt()) {
        const idTokenPayload = decodeJwtPayload<{ auth_time?: number }>(tokens.idToken?.toString())
        markSessionStart(authTimeToDate(idTokenPayload?.auth_time))
      }
    }
    makeAuth().catch((error) => console.error("Error making auth:", error))
  }, [])

  const signOut = useCallback(async () => {
    if (signOutInProgress.current) return
    signOutInProgress.current = true
    try {
      if (isKeycloak) {
        clearSessionStart()
        await authRef.current.signoutRedirect({
          post_logout_redirect_uri: `${window.location.origin}/`,
        })
        return
      }

      try {
        await amplifySignOut({ global: true })
      } catch (error) {
        console.error("amplifySignOut failed:", error)
      }
      try {
        await authRef.current.removeUser()
      } catch (error) {
        console.error("auth.removeUser failed:", error)
      }
      clearSessionStart()

      const returnTo = `${window.location.origin}/`
      if (!cognitoDomain || !cognitoClientId) {
        console.error(
          "Cannot redirect to Cognito /logout: missing VITE_COGNITO_DOMAIN or VITE_COGNITO_USER_POOL_CLIENT_ID",
        )
        window.location.href = returnTo
        return
      }
      const params = new URLSearchParams({
        client_id: cognitoClientId,
        logout_uri: returnTo,
      })
      window.location.href = `${cognitoDomain}/logout?${params.toString()}`
    } catch (error) {
      signOutInProgress.current = false
      console.error("Error signing out:", error)
    }
  }, [])

  return <PortalAuthContext.Provider value={{ signOut, authUser }}>{children}</PortalAuthContext.Provider>
}

export const usePortalAuth = (): PortalAuthValue => {
  const ctx = useContext(PortalAuthContext)
  if (!ctx) throw new Error("usePortalAuth must be used inside <PortalAuthProvider>")
  return ctx
}
