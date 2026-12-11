import { createFileRoute } from "@tanstack/react-router"

import GroupsPage from "../pages/GroupsPage"

export const Route = createFileRoute("/organization/groups/")({
  component: GroupsPage,
  pendingComponent: () => null,
  staticData: {
    breadcrumb: null,
    disableBack: true,
  },
})
