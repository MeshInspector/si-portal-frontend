import { createFileRoute, Outlet } from "@tanstack/react-router"

export const Route = createFileRoute("/settings")({
  component: () => <Outlet />,
  pendingComponent: () => null,
  staticData: { breadcrumb: null, disableBack: true },
})
