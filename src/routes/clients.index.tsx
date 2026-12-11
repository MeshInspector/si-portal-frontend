import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import ClientsListPage from "../pages/ClientsListPage"

export const Route = createFileRoute("/clients/")({
  component: ClientsListPage,
  validateSearch: z.object({
    tab: z.enum(["clients", "summary"]).optional(),
    searchTerm: z.string().optional(),
    page: z.coerce.number().optional(),
    size: z.coerce.number().optional(),
    sort: z.string().optional(),
    accountUid: z.string().optional(),
    transactionType: z.enum(["SPENDING", "TOP_UP"]).optional(),
  }),
  pendingComponent: () => null,
  staticData: {
    breadcrumb: null,
    disableBack: true,
  },
})
