export const CUSTOMIZATION_APPS = [
  { value: "SmileInspector", label: "SmileInspector" },
  { value: "SmileInspectorViewer", label: "Doctor Viewer" },
] as const

export const CONFIGURATION_TYPE_LABELS: Record<string, string> = {
  DEFAULT: "Default",
  ACCOUNT: "Account",
  USER: "User",
}

export const PRESET_COLORS = [
  { key: "background", palette: "Background", hint: "Main app/viewer background", fallback: "#EEF0F5" },
  { key: "accent", palette: "Accent", hint: "Buttons, active states, selected items", fallback: "#1C9C01" },
  { key: "hover", palette: "Hover", hint: "Hover and soft selected states", fallback: "#BBE1B3" },
  { key: "text", palette: "Text", hint: "Primary interface text", fallback: "#181A1D" },
] as const

export type PresetColorKey = (typeof PRESET_COLORS)[number]["key"]
export type PresetColors = Record<PresetColorKey, string>

export const DEFAULT_PRESET_COLORS: PresetColors = Object.fromEntries(
  PRESET_COLORS.map((color) => [color.key, color.fallback]),
) as PresetColors

export const USER_THEME = { configName: "UserTheme.json", mimeType: "application/json" } as const

export const PRESET_UPLOADS = [
  {
    key: "squareLogo",
    configName: "SquareLogo.svg",
    mimeType: "image/svg+xml",
    label: "Square logo",
    accept: ".svg",
    caption: "Click or drop · SVG, 1:1",
  },
  {
    key: "wideLogo",
    configName: "WideLogo.svg",
    mimeType: "image/svg+xml",
    label: "Wide logo",
    accept: ".svg",
    caption: "Click or drop · SVG, about 4.5:1",
  },
] as const

export type PresetUpload = (typeof PRESET_UPLOADS)[number]
export type PresetUploadKey = PresetUpload["key"]

type Rgb = [number, number, number]

export const HEX_PATTERN = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

const hexToRgb = (hex: string, fallback: string): Rgb => {
  const value = HEX_PATTERN.test(hex.trim()) ? hex.trim() : fallback
  const full = value.length === 4 ? `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}` : value
  const channel = (at: number) => Number.parseInt(full.slice(at, at + 2), 16)
  return [channel(1), channel(3), channel(5)]
}

const rgbToHex = (rgb: unknown): string | null => {
  if (!Array.isArray(rgb) || rgb.length < 3) return null
  const channels = rgb.slice(0, 3).map((value) => Math.round(Number(value)))
  if (channels.some((value) => !Number.isFinite(value) || value < 0 || value > 255)) return null
  return `#${channels.map((value) => value.toString(16).padStart(2, "0")).join("")}`.toUpperCase()
}

const buildUserThemeConfig = (colors: PresetColors) => ({
  ImGuiPreset: "SmileInspector",
  Palette: Object.fromEntries(
    PRESET_COLORS.map(({ key, palette, fallback }) => [palette, hexToRgb(colors[key], fallback)]),
  ),
})

export const buildUserThemeFile = (colors: PresetColors): File =>
  new File([JSON.stringify(buildUserThemeConfig(colors), null, 2)], USER_THEME.configName, {
    type: USER_THEME.mimeType,
  })

export const parseUserThemeColors = (raw: unknown): PresetColors => {
  const palette = ((raw ?? {}) as { Palette?: Record<string, unknown> }).Palette ?? {}
  return Object.fromEntries(
    PRESET_COLORS.map(({ key, palette: name, fallback }) => [key, rgbToHex(palette[name]) ?? fallback]),
  ) as PresetColors
}
