import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import BillingPage from "../pages/Billing/BillingPage"

export const Route = createFileRoute("/billing/")({
  component: BillingPage,
  validateSearch: z.object({
    page: z.coerce.number().optional(),
    size: z.coerce.number().optional(),
    sort: z.string().optional(),
  }),
  staticData: {
    breadcrumb: null,
    disableBack: true,
  },
})
