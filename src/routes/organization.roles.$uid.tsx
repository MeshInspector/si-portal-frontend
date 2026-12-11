import { createFileRoute } from "@tanstack/react-router"

import RolePage from "../pages/RolePage"
import { UmsApiService } from "../services"

export const Route = createFileRoute("/organization/roles/$uid")({
  loader: ({ params }) => UmsApiService.getRole(params.uid),
  component: RolePage,
  pendingComponent: () => null,
  staticData: {
    breadcrumb: ({ params, loaderData }) => {
      const roleName = (loaderData as { name?: string } | undefined)?.name
      return { title: roleName ?? params.uid, link: false }
    },
  },
})
