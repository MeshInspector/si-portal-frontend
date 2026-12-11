import { createFileRoute } from "@tanstack/react-router"

import BillingCreditsPage from "../pages/Billing/BillingCreditsPage"

export const Route = createFileRoute("/billing/credits")({
  component: BillingCreditsPage,
  staticData: {
    breadcrumb: { title: "Buy credits" },
  },
})
