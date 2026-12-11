import { createFileRoute } from "@tanstack/react-router"

import GroupPage from "../pages/GroupPage"
import { UmsApiService } from "../services"

export const Route = createFileRoute("/organization/groups/$uid")({
  loader: ({ params }) => UmsApiService.getGroup(params.uid),
  component: GroupPage,
  pendingComponent: () => null,
  staticData: {
    breadcrumb: ({ params, loaderData }) => {
      const groupName = (loaderData as { name?: string } | undefined)?.name
      return { title: groupName ?? params.uid, link: false }
    },
  },
})
