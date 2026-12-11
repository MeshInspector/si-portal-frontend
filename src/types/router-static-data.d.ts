import type { BreadcrumbItemType } from "antd/es/breadcrumb/Breadcrumb"

type BreadcrumbItemConfig = {
  title: BreadcrumbItemType["title"]
  path?: string
  link?: boolean
}

type BreadcrumbMatch = {
  params: Record<string, string>
  loaderData?: unknown
}

type BreadcrumbHandle = BreadcrumbItemConfig | ((match: BreadcrumbMatch) => BreadcrumbItemConfig | null) | null

declare module "@tanstack/router-core" {
  interface StaticDataRouteOption {
    breadcrumb?: BreadcrumbHandle
    disableBack?: boolean
    backFallback?: string
  }
}
