import { createFileRoute } from "@tanstack/react-router"

import EffectiveConfigurationPage from "../pages/EffectiveConfigurationPage"

export const Route = createFileRoute("/configurations/effective/$uid")({
  component: EffectiveConfigurationPage,
  staticData: {
    breadcrumb: ({ params }) => ({ title: params.uid, link: false }),
    backFallback: "/configurations",
  },
})
