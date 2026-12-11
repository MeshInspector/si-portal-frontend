import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/settings/general")({
  beforeLoad: () => {
    throw redirect({ to: "/user-profile" })
  },
  pendingComponent: () => null,
  staticData: { breadcrumb: null, disableBack: true },
})
