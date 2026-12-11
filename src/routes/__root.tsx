import { createRootRouteWithContext } from "@tanstack/react-router"

import AppOutlet from "../components/Outlet/Outlet"
import { NotFound } from "../pages/NotFound"
import type { RootRouterContext } from "../router"

export const Route = createRootRouteWithContext<RootRouterContext>()({
  component: AppOutlet,
  notFoundComponent: () => <NotFound />,
})
