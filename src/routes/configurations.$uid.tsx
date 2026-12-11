import { createFileRoute } from "@tanstack/react-router"

import ConfigurationDetailsPage from "../pages/ConfigurationDetailsPage"

export const Route = createFileRoute("/configurations/$uid")({
  component: ConfigurationDetailsPage,
  staticData: {
    breadcrumb: ({ params }) => ({ title: params.uid, link: false }),
    backFallback: "/configurations",
  },
})
