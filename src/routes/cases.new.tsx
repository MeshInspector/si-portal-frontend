import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import CaseCreatePage from "../pages/CaseCreatePage"

export const Route = createFileRoute("/cases/new")({
  component: CaseCreatePage,
  validateSearch: z.object({
    refinedCaseCode: z.string().optional(),
  }),
  staticData: {
    breadcrumb: { title: "Create" },
    backFallback: "/cases",
  },
})
