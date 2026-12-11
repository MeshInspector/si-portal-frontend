import { createRootRoute, createRouter, RouterProvider } from "@tanstack/react-router"

import "./App.css"
import AppOutlet from "./components/Outlet/Outlet.tsx"
import { useUserPermissions } from "./contexts/AuthPermissionsContext.tsx"
import { useAccessControl } from "./hooks/use-access-control.hook.ts"
import { router } from "./router"

const rootRouteNoAuth = createRootRoute({
  notFoundComponent: () => null,
  component: AppOutlet,
})

const routerNoAuth = createRouter({
  routeTree: rootRouteNoAuth,
})

function App() {
  const { isFetched: isUserFetched } = useUserPermissions()
  const { canManageAccount, canManageExternalIdp, canManageBilling, canManageClients, canManageWebhookConfigurations } =
    useAccessControl()

  if (!isUserFetched) {
    return <RouterProvider router={routerNoAuth} />
  }

  return (
    <RouterProvider
      router={router}
      context={{
        canManageAccount,
        canManageExternalIdp,
        canManageBilling,
        canManageClients,
        canManageWebhookConfigurations,
      }}
    />
  )
}

export default App
