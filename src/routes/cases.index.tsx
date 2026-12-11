import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import CaseListPage from "../pages/CaseListPage"

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .catch(undefined)

export const Route = createFileRoute("/cases/")({
  component: CaseListPage,
  validateSearch: z.object({
    page: z.coerce.number().optional(),
    size: z.coerce.number().optional(),
    sort: z.string().optional(),
    q: z.string().optional(),
    caseType: z.string().optional(),
    createdFrom: isoDate,
    createdTo: isoDate,
    showAll: z.boolean().optional(),
    accountUids: z.array(z.string()).optional(),
  }),
  staticData: {
    breadcrumb: null,
    disableBack: true,
  },
})
