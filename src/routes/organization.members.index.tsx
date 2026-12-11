import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import MembersListPage from "../pages/MembersListPage"

export const Route = createFileRoute("/organization/members/")({
  component: MembersListPage,
  validateSearch: z.object({
    searchTerm: z.string().optional(),
    page: z.coerce.number().optional(),
    size: z.coerce.number().optional(),
    sort: z.string().optional(),
  }),
  pendingComponent: () => null,
  staticData: {
    breadcrumb: null,
    disableBack: true,
  },
})
