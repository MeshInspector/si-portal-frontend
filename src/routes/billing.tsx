import { createFileRoute, Outlet, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/billing")({
  beforeLoad: ({ context }) => {
    if (!context.canManageBilling) {
      throw redirect({ to: "/404" })
    }
  },
  component: () => <Outlet />,
  staticData: {
    breadcrumb: { title: "Billing" },
  },
})
