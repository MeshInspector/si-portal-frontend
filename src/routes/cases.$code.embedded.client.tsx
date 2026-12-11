import { createFileRoute } from "@tanstack/react-router"

import CasePage from "../pages/CasePage"

export const Route = createFileRoute("/cases/$code/embedded/client")({
  component: CasePage,
  staticData: {
    breadcrumb: { title: "Doctor Viewer as client" },
    backFallback: "/cases",
  },
})
