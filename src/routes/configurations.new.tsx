import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import ConfigurationCreatePage from "../pages/ConfigurationCreatePage"

export const Route = createFileRoute("/configurations/new")({
  component: ConfigurationCreatePage,
  validateSearch: z.object({
    type: z.enum(["DEFAULT", "ACCOUNT", "USER"]).optional(),
  }),
  staticData: {
    breadcrumb: { title: "Create" },
    backFallback: "/configurations",
  },
})
