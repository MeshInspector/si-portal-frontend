import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import RolesPage from "../pages/RolesPage"

export const Route = createFileRoute("/organization/roles/")({
  component: RolesPage,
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
