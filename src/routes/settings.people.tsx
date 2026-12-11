import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/settings/people")({
  beforeLoad: () => {
    throw redirect({ to: "/organization/members" })
  },
  pendingComponent: () => null,
  staticData: { breadcrumb: null, disableBack: true },
})
