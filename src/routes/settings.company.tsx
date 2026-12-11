import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/settings/company")({
  beforeLoad: () => {
    throw redirect({ to: "/organization" })
  },
  pendingComponent: () => null,
  staticData: { breadcrumb: null, disableBack: true },
})
