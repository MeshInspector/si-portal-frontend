import { Tag } from "antd"
import type { ColumnType } from "antd/es/table/interface"

import type { EffectiveConfigurationSource } from "../../types/effective-configuration.ts"

export const STRATEGY_HUMAN_READABLE_NAME: Record<string, string> = {
  "json-merge": "JSON",
  "direct-override": "Binary",
}

export const SCOPE_TAG_COLORS: Record<string, string> = {
  default: "default",
  account: "blue",
  user: "green",
}

export const STRATEGY_TAG_COLORS: Record<string, string> = {
  "json-merge": "blue",
  "direct-override": "default",
}

export const SOURCE_PRIORITY: Record<string, number> = {
  default: 0,
  account: 1,
  user: 2,
}

export const SOURCE_TYPE_SHORT: Record<EffectiveConfigurationSource["type"], string> = {
  default: "D",
  account: "A",
  user: "U",
}

export const humanizeStrategy = (strategy: string): string => {
  return STRATEGY_HUMAN_READABLE_NAME[strategy] || strategy
}

export const STRATEGY_OPTIONS: { value: string; label: string }[] = [
  { value: "json-merge", label: humanizeStrategy("json-merge") },
  { value: "direct-override", label: humanizeStrategy("direct-override") },
]

export const sortSources = (sources: EffectiveConfigurationSource[]): EffectiveConfigurationSource[] =>
  [...sources].sort(
    (a, b) => (SOURCE_PRIORITY[a.type.toLowerCase()] ?? 0) - (SOURCE_PRIORITY[b.type.toLowerCase()] ?? 0),
  )

export const renderScopeTag = (type: string) => (
  <Tag color={SCOPE_TAG_COLORS[type.toLowerCase()] ?? "default"}>{type.toUpperCase()}</Tag>
)

export const renderStrategyTag = (strategy: string) => (
  <Tag color={STRATEGY_TAG_COLORS[strategy] ?? "default"}>{humanizeStrategy(strategy)}</Tag>
)

export const formatFromMimeType = (mimeType: string): "JSON" | "Binary" =>
  mimeType === "application/json" ? "JSON" : "Binary"

export const renderFormatTag = (mimeType: string) => {
  const isJson = mimeType === "application/json"
  return <Tag color={isJson ? "blue" : "default"}>{isJson ? "JSON" : "Binary"}</Tag>
}

export const SOURCE_COLUMNS: ColumnType<EffectiveConfigurationSource>[] = [
  {
    title: "Scope",
    dataIndex: "type",
    key: "type",
    width: 120,
    render: (value: string) => renderScopeTag(value),
  },
  {
    title: "Version",
    dataIndex: "version",
    key: "version",
    width: 140,
  },
  {
    title: "MIME Type",
    dataIndex: "mimeType",
    key: "mimeType",
    ellipsis: true,
  },
]
