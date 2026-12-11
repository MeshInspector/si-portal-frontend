import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { App as AntApp } from "antd"
import type React from "react"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "antd/dist/reset.css"
import type { User } from "oidc-client-ts"
import type { AuthProviderProps } from "react-oidc-context"
import { AuthProvider } from "react-oidc-context"

import "./styles/global.css"
import App from "./App.tsx"
import { configureCognito } from "./auth/amplify-config.ts"
import { isKeycloak } from "./auth/provider.ts"
import { getUserManager } from "./auth/user-manager.ts"
import ThemeWrapper from "./components/ThemeWrapper/ThemeWrapper.tsx"
import { AuthPermissionsProvider } from "./contexts/AuthPermissionsContext.tsx"
import { PortalAuthProvider } from "./contexts/PortalAuthContext.tsx"
import ThemeProvider from "./contexts/ThemeContext.tsx"
import { router } from "./router.tsx"

const queryClient = new QueryClient()

const cognitoConfig: AuthProviderProps = {
  authority: `https://cognito-idp.us-east-1.amazonaws.com/${import.meta.env.VITE_COGNITO_USER_POOL_ID}`,
  client_id: import.meta.env.VITE_COGNITO_USER_POOL_CLIENT_ID,
  redirect_uri: `${window.location.origin}/`,
  response_type: "code",
  scope: "email openid phone profile aws.cognito.signin.user.admin",
  post_logout_redirect_uri: `${window.location.origin}`,
}

if (!isKeycloak) {
  configureCognito()
}

// the real router is created before the sign-in callback, so it must be told about the new url itself
const onSigninCallback = (user: User | undefined) => {
  const returnTo = (user?.state as { returnTo?: string } | undefined)?.returnTo
  router.history.replace(returnTo ?? "/")
}

const oidcConfig: AuthProviderProps = isKeycloak
  ? { userManager: getUserManager(), onSigninCallback }
  : { ...cognitoConfig, onSigninCallback }

const RootApp: React.ReactNode = (
  <StrictMode>
    <AuthProvider {...oidcConfig}>
      <PortalAuthProvider>
        <QueryClientProvider client={queryClient}>
          <AuthPermissionsProvider>
            <ThemeWrapper>
              <AntApp>
                <ThemeProvider>
                  <App />
                </ThemeProvider>
              </AntApp>
            </ThemeWrapper>
          </AuthPermissionsProvider>
        </QueryClientProvider>
      </PortalAuthProvider>
    </AuthProvider>
  </StrictMode>
)

createRoot(document.getElementById("root")!).render(RootApp)
