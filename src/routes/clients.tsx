import { createFileRoute, Outlet, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/clients")({
  beforeLoad: ({ context }) => {
    if (!context.canManageClients) throw redirect({ to: "/404" })
  },
  component: () => <Outlet />,
  pendingComponent: () => null,
  staticData: {
    breadcrumb: { title: "My Clients" },
  },
})
