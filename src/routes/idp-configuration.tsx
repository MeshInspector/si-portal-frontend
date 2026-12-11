import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/idp-configuration")({
  beforeLoad: ({ context }) => {
    if (!context.canManageExternalIdp) {
      throw redirect({ to: "/404" })
    }
  },
  pendingComponent: () => null,
  staticData: {
    breadcrumb: { title: "IdP Configuration" },
    disableBack: true,
  },
})
