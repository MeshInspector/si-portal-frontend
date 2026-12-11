import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import EffectiveConfigurationPage from "../pages/EffectiveConfigurationPage"

export const Route = createFileRoute("/configurations/effective/by-name/$appName/$configName")({
  component: EffectiveConfigurationPage,
  validateSearch: z.object({
    version: z.string().min(1),
    userUid: z.string().optional(),
  }),
  staticData: {
    breadcrumb: ({ params }) => ({
      title: `${params.appName} / ${params.configName}`,
      link: false,
    }),
    backFallback: "/configurations",
  },
})
