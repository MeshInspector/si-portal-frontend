import { UserManager, WebStorageStateStore } from "oidc-client-ts"

let instance: UserManager | null = null

export const getUserManager = (): UserManager => {
  if (instance) return instance

  const keycloakUrl = import.meta.env.VITE_KEYCLOAK_URL
  const realm = import.meta.env.VITE_KEYCLOAK_REALM
  const clientId = import.meta.env.VITE_KEYCLOAK_CLIENT_ID

  if (!keycloakUrl || !realm || !clientId) {
    console.error("Keycloak is not configured; set VITE_KEYCLOAK_URL, VITE_KEYCLOAK_REALM and VITE_KEYCLOAK_CLIENT_ID")
  }

  instance = new UserManager({
    authority: `${keycloakUrl?.replace(/\/$/, "")}/realms/${realm}`,
    client_id: clientId,
    redirect_uri: `${window.location.origin}/`,
    post_logout_redirect_uri: `${window.location.origin}/`,
    response_type: "code",
    scope: "openid profile email",
    userStore: new WebStorageStateStore({ store: window.localStorage }),
    automaticSilentRenew: true,
  })
  return instance
}

export const getFreshAccessToken = async (skewSeconds: number): Promise<string | null> => {
  const manager = getUserManager()
  const user = await manager.getUser()
  if (!user) {
    return null
  }
  const now = Math.floor(Date.now() / 1000)
  if (!user.expires_at || user.expires_at < now + skewSeconds) {
    try {
      const renewed = await manager.signinSilent()
      return renewed?.access_token ?? null
    } catch (error) {
      console.error("Silent token renewal failed:", error)
      return null
    }
  }
  return user.access_token ?? null
}
