import { LeftOutlined } from "@ant-design/icons"
import { Link, useMatches, useRouter } from "@tanstack/react-router"
import { Breadcrumb, Button, Grid } from "antd"
import type React from "react"

import "./styles.css"

type BreadcrumbItem = { title: React.ReactNode; path: string; link: boolean }
type BreadcrumbMatch = ReturnType<typeof useMatches>[number]

const ROOT_ROUTE_IDS = new Set(["__root__", "/"])

const resolveCrumb = (match: BreadcrumbMatch): BreadcrumbItem | null => {
  const breadcrumb = match.staticData?.breadcrumb
  const resolved = typeof breadcrumb === "function" ? breadcrumb(match) : breadcrumb
  if (!resolved) return null
  return { title: resolved.title, path: resolved.path ?? match.fullPath, link: resolved.link !== false }
}

const Breadcrumbs: React.FC = () => {
  const matches = useMatches()
  const router = useRouter()
  const isMobile = Grid.useBreakpoint().md === false

  const crumbs = matches
    .filter((m) => !ROOT_ROUTE_IDS.has(m.routeId))
    .map(resolveCrumb)
    .filter((c): c is BreadcrumbItem => c !== null)

  const isBackDisabled = matches.some((m) => m.staticData?.disableBack === true)
  const backFallback = matches.reduce<string | null>((found, m) => m.staticData?.backFallback ?? found, null)

  const handleBack = () => {
    if (backFallback && router.history.length <= 1) {
      router.navigate({ to: backFallback })
    } else {
      router.history.go(-1)
    }
  }

  if (isMobile) {
    const parent = crumbs.at(-2)
    if (isBackDisabled || !parent) return null
    const handleMobileBack = () => {
      if (router.history.length <= 1 && !backFallback && parent.link) {
        router.navigate({ to: parent.path })
      } else {
        handleBack()
      }
    }
    return (
      <div className="breadcrumbs-row">
        <Button type="link" onClick={handleMobileBack} className="breadcrumbs-parent">
          <LeftOutlined /> {parent.title}
        </Button>
      </div>
    )
  }

  const items = crumbs.map((crumb, index) => {
    const isLast = index === crumbs.length - 1
    if (isLast || !crumb.link) return { title: crumb.title }
    return { title: <Link to={crumb.path}>{crumb.title}</Link> }
  })

  return (
    <div className="breadcrumbs-row">
      <Button type="text" icon={<LeftOutlined />} onClick={handleBack} aria-label="Back" disabled={isBackDisabled} />
      <Breadcrumb items={items} />
    </div>
  )
}

export default Breadcrumbs
