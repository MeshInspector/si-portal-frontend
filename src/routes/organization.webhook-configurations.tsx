import { createFileRoute, redirect } from "@tanstack/react-router"

import WebhookConfigurationsPage from "../pages/WebhookConfigurationsPage"

export const Route = createFileRoute("/organization/webhook-configurations")({
  beforeLoad: ({ context }) => {
    if (!context.canManageWebhookConfigurations) throw redirect({ to: "/404" })
  },
  component: WebhookConfigurationsPage,
  pendingComponent: () => null,
  staticData: {
    breadcrumb: null,
    disableBack: true,
  },
})
