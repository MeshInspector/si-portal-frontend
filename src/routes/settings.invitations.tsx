import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/settings/invitations")({
  beforeLoad: () => {
    throw redirect({ to: "/organization/invites" })
  },
  pendingComponent: () => null,
  staticData: { breadcrumb: null, disableBack: true },
})
