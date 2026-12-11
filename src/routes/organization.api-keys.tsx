import { createFileRoute, redirect } from "@tanstack/react-router"

import ApiKeysPage from "../pages/ApiKeysPage"

export const Route = createFileRoute("/organization/api-keys")({
  beforeLoad: ({ context }) => {
    if (!context.canManageAccount) throw redirect({ to: "/404" })
  },
  component: ApiKeysPage,
  pendingComponent: () => null,
  staticData: {
    breadcrumb: null,
    disableBack: true,
  },
})
