import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import ConfigurationsPage from "../pages/ConfigurationsPage"

export const Route = createFileRoute("/configurations/")({
  component: ConfigurationsPage,
  validateSearch: z.object({
    tab: z.enum(["presets", "configurations", "effective"]).optional().catch(undefined),
    scope: z.enum(["DEFAULT", "ACCOUNT", "USER"]).optional().catch(undefined),
    page: z.coerce.number().optional(),
    size: z.coerce.number().optional(),
    searchTerm: z.string().optional(),
    sort: z.string().optional(),
    showAll: z.boolean().optional(),
    accountUid: z.string().optional(),
    userUid: z.string().optional(),
    versionMin: z.string().optional(),
    versionMax: z.string().optional(),
    strategy: z.string().optional(),
    targetAccountUid: z.string().optional(),
    targetUserUid: z.string().optional(),
  }),
  staticData: {
    breadcrumb: null,
    disableBack: true,
  },
})
