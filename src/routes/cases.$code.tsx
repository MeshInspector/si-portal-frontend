import { createFileRoute } from "@tanstack/react-router"

import CasePage from "../pages/CasePage"

interface CaseFileSearch {
  path?: string
  page?: number
  size?: number
  q?: string
}

export const Route = createFileRoute("/cases/$code")({
  component: CasePage,
  preload: true,
  validateSearch: (search: Record<string, unknown>): CaseFileSearch => ({
    path: typeof search.path === "string" ? search.path : undefined,
    page: search.page != null ? Number(search.page) : undefined,
    size: search.size != null ? Number(search.size) : undefined,
    q: typeof search.q === "string" ? search.q : undefined,
  }),
  staticData: {
    breadcrumb: ({ params }) => ({ title: params.code, path: `/cases/${params.code}` }),
    backFallback: "/cases",
  },
})
