export type AuthProviderName = "cognito" | "keycloak"

export const authProviderName: AuthProviderName =
  import.meta.env.VITE_AUTH_PROVIDER === "keycloak" ? "keycloak" : "cognito"

export const isKeycloak = authProviderName === "keycloak"
