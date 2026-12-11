import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/settings/idp-configuration")({
  beforeLoad: () => {
    throw redirect({ to: "/idp-configuration" })
  },
  pendingComponent: () => null,
  staticData: { breadcrumb: null, disableBack: true },
})
