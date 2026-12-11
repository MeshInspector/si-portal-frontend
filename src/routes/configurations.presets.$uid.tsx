import { createFileRoute } from "@tanstack/react-router"

import PresetFormPage from "../pages/PresetFormPage"

export const Route = createFileRoute("/configurations/presets/$uid")({
  component: PresetFormPage,
  staticData: {
    breadcrumb: { title: "Preset" },
  },
})
