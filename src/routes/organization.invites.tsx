import { createFileRoute, redirect } from "@tanstack/react-router"

import InvitesListPage from "../pages/InvitesListPage"

export const Route = createFileRoute("/organization/invites")({
  beforeLoad: ({ context }) => {
    if (!context.canManageAccount) throw redirect({ to: "/404" })
  },
  component: InvitesListPage,
  pendingComponent: () => null,
  staticData: {
    breadcrumb: { title: "Invites" },
    disableBack: true,
  },
})
