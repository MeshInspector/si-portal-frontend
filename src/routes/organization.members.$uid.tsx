import { createFileRoute, redirect } from "@tanstack/react-router"

import MemberPage from "../pages/MemberPage"
import { UmsApiService } from "../services"

export const Route = createFileRoute("/organization/members/$uid")({
  beforeLoad: ({ context }) => {
    if (!context.canManageAccount) {
      throw redirect({ to: "/404" })
    }
  },
  loader: ({ params }) => UmsApiService.getUser(params.uid),
  component: MemberPage,
  pendingComponent: () => null,
  staticData: {
    breadcrumb: ({ params, loaderData }) => {
      const userEmail = (loaderData as { email?: string } | undefined)?.email
      return { title: userEmail ?? params.uid, link: false }
    },
  },
})
