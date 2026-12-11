import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import ClientPage from "../pages/ClientPage"
import { UmsApiService } from "../services"

export const Route = createFileRoute("/clients/$accountUid")({
  loader: ({ params }) => UmsApiService.getAccount(params.accountUid),
  component: ClientPage,
  validateSearch: z.object({
    page: z.coerce.number().optional(),
    size: z.coerce.number().optional(),
    sort: z.string().optional(),
  }),
  pendingComponent: () => null,
  staticData: {
    breadcrumb: ({ params, loaderData }) => {
      const accountName = (loaderData as { accountName?: string } | undefined)?.accountName
      return { title: accountName ?? params.accountUid, link: false }
    },
  },
})
