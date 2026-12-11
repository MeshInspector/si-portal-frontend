import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import PresetFormPage from "../pages/PresetFormPage"

export const Route = createFileRoute("/configurations/presets/new")({
  component: PresetFormPage,
  validateSearch: z.object({
    type: z.enum(["DEFAULT", "ACCOUNT", "USER"]).optional(),
  }),
  staticData: {
    breadcrumb: { title: "New Preset" },
  },
})
