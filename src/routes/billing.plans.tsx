import { createFileRoute } from "@tanstack/react-router"

import BillingPlansPage from "../pages/Billing/BillingPlansPage"

export const Route = createFileRoute("/billing/plans")({
  component: BillingPlansPage,
  staticData: {
    breadcrumb: { title: "Plans" },
  },
})
