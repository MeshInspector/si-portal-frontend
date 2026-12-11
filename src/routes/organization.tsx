import { createFileRoute } from "@tanstack/react-router"

import OrganizationPage from "../pages/OrganizationPage"

export const Route = createFileRoute("/organization")({
  component: OrganizationPage,
  pendingComponent: () => null,
  staticData: {
    breadcrumb: { title: "Organization" },
  },
})
