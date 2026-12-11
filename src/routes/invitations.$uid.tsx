import { createFileRoute } from "@tanstack/react-router"

import InvitationPage from "../pages/InvitationPage"

export const Route = createFileRoute("/invitations/$uid")({
  component: InvitationPage,
  pendingComponent: () => null,
  staticData: {
    breadcrumb: { title: "Invitation" },
    disableBack: true,
  },
})
