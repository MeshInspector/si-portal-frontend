import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/organization/")({
  beforeLoad: ({ context }) => {
    if (context.canManageAccount) throw redirect({ to: "/organization/members" })
    if (context.canManageExternalIdp) throw redirect({ to: "/idp-configuration" })
    throw redirect({ to: "/404" })
  },
  pendingComponent: () => null,
  staticData: {
    breadcrumb: null,
    disableBack: true,
  },
})
