import { createFileRoute, Outlet, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/organization/members")({
  beforeLoad: ({ context }) => {
    if (!context.canManageAccount) throw redirect({ to: "/404" })
  },
  component: () => <Outlet />,
  pendingComponent: () => null,
  staticData: {
    breadcrumb: { title: "Members" },
  },
})
