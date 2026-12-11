import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/settings/people/$uid")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/organization/members/$uid", params: { uid: params.uid } })
  },
  pendingComponent: () => null,
  staticData: { breadcrumb: null, disableBack: true },
})
