import { createRouter } from "@tanstack/react-router"

import { routeTree } from "./routeTree.gen"

export interface RootRouterContext {
  canManageAccount: boolean
  canManageExternalIdp: boolean
  canManageBilling: boolean
  canManageClients: boolean
  canManageWebhookConfigurations: boolean
}

export const router = createRouter({
  routeTree,
  context: {
    canManageAccount: false,
    canManageExternalIdp: false,
    canManageBilling: false,
    canManageClients: false,
    canManageWebhookConfigurations: false,
  },
})

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}
