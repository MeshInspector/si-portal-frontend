import { createFileRoute, Outlet, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/configurations")({
  beforeLoad: ({ context }) => {
    if (!context.canManageAccount) throw redirect({ to: "/404" })
  },
  component: () => <Outlet />,
  staticData: {
    breadcrumb: { title: "Configurations" },
  },
})
