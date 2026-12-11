import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/settings/roles")({
  beforeLoad: () => {
    throw redirect({ to: "/organization/roles" })
  },
  pendingComponent: () => null,
  staticData: { breadcrumb: null, disableBack: true },
})
