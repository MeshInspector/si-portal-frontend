import { createLazyFileRoute } from "@tanstack/react-router"

import IdpConfigurationPage from "../pages/IdpConfigurationPage"

export const Route = createLazyFileRoute("/idp-configuration")({
  component: IdpConfigurationPage,
})
