import { MinusSquareOutlined, PlusSquareOutlined } from "@ant-design/icons"
import { useNavigate } from "@tanstack/react-router"
import type { TablePaginationConfig } from "antd"
import { Space, Table, Tag, Tooltip, Typography } from "antd"
import type { ColumnType, FilterValue, SorterResult } from "antd/es/table/interface"
import type { MouseEvent } from "react"

import DownloadButton from "../../components/DownloadButton"
import HighlightedText from "../../components/HighlightedText"
import TableSkeleton from "../../components/TableSkeleton/TableSkeleton.tsx"
import type { EffectiveConfiguration, EffectiveConfigurationSource } from "../../types/effective-configuration.ts"
import { formatDateTime } from "../../utils/format-value.util.ts"
import { MOBILE_CARDS_TABLE_CLASS, withMobileLabels } from "../../utils/mobile-table.util.ts"
import {
  renderScopeTag,
  renderStrategyTag,
  SCOPE_TAG_COLORS,
  SOURCE_COLUMNS,
  SOURCE_TYPE_SHORT,
  sortSources,
} from "./effective-shared.tsx"
import ListEmptyState from "./ListEmptyState.tsx"

const { Title, Text } = Typography

const SORTABLE_COLS = ["appName", "configName", "requestedMaxVersion", "strategy", "modifiedAt"]

const renderSources = (sources: EffectiveConfigurationSource[]) => {
  if (sources.length === 0) {
    return <span>—</span>
  }
  const tooltip = (
    <Space orientation="vertical" size={2}>
      {sources.map((s) => (
        <span key={s.uid}>
          {s.type.toUpperCase()} · v{s.version}
        </span>
      ))}
    </Space>
  )
  return (
    <Tooltip title={tooltip}>
      <Space size={4}>
        {sources.map((s) => (
          <Tag key={s.uid} color={SCOPE_TAG_COLORS[s.type]}>
            {SOURCE_TYPE_SHORT[s.type]}
          </Tag>
        ))}
      </Space>
    </Tooltip>
  )
}

const searchableColumn = (
  title: string,
  key: "appName" | "configName",
  highlight: string,
): ColumnType<EffectiveConfiguration> => ({
  title,
  dataIndex: key,
  key,
  ellipsis: true,
  width: 180,
  render: (value: string) => <HighlightedText text={value} highlight={highlight} />,
})

const TABLE_COLUMNS: ColumnType<EffectiveConfiguration>[] = [
  {
    title: "Version",
    dataIndex: "requestedMaxVersion",
    key: "requestedMaxVersion",
    width: 140,
    render: (value: string | null) => value ?? "—",
  },
  {
    title: "Format",
    dataIndex: "strategy",
    key: "strategy",
    width: 160,
    render: (value: string) => renderStrategyTag(value),
  },
  {
    title: "Scope",
    dataIndex: "type",
    key: "scope",
    width: 110,
    render: (value: string) => renderScopeTag(value),
  },
  {
    title: "Sources",
    key: "sources",
    width: 160,
    render: (_value, record) => renderSources(record.sources),
  },
  {
    title: "Modified",
    dataIndex: "modifiedAt",
    key: "modifiedAt",
    width: 180,
    render: (value: string) => formatDateTime(value),
  },
  {
    title: "Download",
    key: "downloadUrl",
    width: 120,
    render: (_value, record) => <DownloadButton url={record.downloadUrl} filename={record.configName} />,
  },
]

export interface EffectiveConfigurationsTableProps {
  data: EffectiveConfiguration[]
  isLoading: boolean
  isInitialLoad: boolean
  page: number
  size: number
  total: number
  sortField?: string
  sortOrder?: "ascend" | "descend"
  searchTerm: string
  hasActiveFilters: boolean
  onClearFilters: () => void
  onTableChange: (
    pagination: TablePaginationConfig,
    _filters: Record<string, FilterValue | null>,
    sorter: SorterResult<EffectiveConfiguration> | SorterResult<EffectiveConfiguration>[],
  ) => void
}

const SKELETON_COLUMNS = TABLE_COLUMNS.map((column) => ({
  title: typeof column.title === "string" ? column.title : "",
  dataIndex: column.key as string,
  key: column.key as string,
}))

const EffectiveConfigurationsTable = ({
  data,
  isLoading,
  isInitialLoad,
  page,
  size,
  total,
  sortField,
  sortOrder,
  searchTerm,
  hasActiveFilters,
  onClearFilters,
  onTableChange,
}: EffectiveConfigurationsTableProps) => {
  const navigate = useNavigate()

  const expandedRowRender = (record: EffectiveConfiguration) => (
    <div className="effective-sources-block">
      <div className="effective-sources-block-header">
        <Title level={5} className="effective-sources-block-title">
          Sources
        </Title>
        <Text type="secondary">({record.sources.length})</Text>
      </div>
      <Table<EffectiveConfigurationSource>
        columns={withMobileLabels(SOURCE_COLUMNS)}
        dataSource={sortSources(record.sources)}
        rowKey="uid"
        pagination={false}
        size="small"
        onRow={(source) => ({
          onClick: (e) => {
            e.stopPropagation()
            navigate({ to: "/configurations/$uid", params: { uid: source.uid } })
          },
          style: { cursor: "pointer" },
        })}
      />
    </div>
  )

  if (isInitialLoad) {
    return <TableSkeleton columns={SKELETON_COLUMNS} sortableColumns={SORTABLE_COLS} />
  }

  const emptyContent = (
    <ListEmptyState entity="effective configurations" hasFilters={hasActiveFilters} onClearFilters={onClearFilters} />
  )

  return (
    <Table<EffectiveConfiguration>
      dataSource={data}
      columns={withMobileLabels(
        [
          searchableColumn("App Name", "appName", searchTerm),
          searchableColumn("Config Name", "configName", searchTerm),
          ...TABLE_COLUMNS,
        ].map((col) => {
          if (!SORTABLE_COLS.includes(col.key as string)) return col
          return { ...col, sorter: true, sortOrder: col.key === sortField ? sortOrder : undefined }
        }),
      )}
      rowKey="uid"
      loading={isLoading}
      scroll={{ x: "max-content" }}
      classNames={{ pagination: { root: "page-table-pagination" } }}
      pagination={{
        current: page,
        pageSize: size,
        total,
        showSizeChanger: true,
        showTotal: (count, range) => `${range[0]}-${range[1]} of ${count}`,
      }}
      onChange={onTableChange}
      expandable={{
        expandedRowRender,
        rowExpandable: (record) => record.sources.length > 0,
        expandIcon: ({ expanded, onExpand, record }) => (
          <button
            type="button"
            className="effective-expand-cell"
            onClick={(e: MouseEvent<HTMLElement>) => {
              e.stopPropagation()
              onExpand(record, e)
            }}
            aria-label={expanded ? "Collapse sources" : "Expand sources"}
            aria-expanded={expanded}
          >
            {expanded ? <MinusSquareOutlined /> : <PlusSquareOutlined />}
          </button>
        ),
      }}
      className={`effective-configurations-table ${MOBILE_CARDS_TABLE_CLASS}`}
      onRow={(record) => ({
        onClick: () => {
          if (record.uid) navigate({ to: "/configurations/effective/$uid", params: { uid: record.uid } })
        },
        style: { cursor: record.uid ? "pointer" : "default" },
      })}
      locale={{
        emptyText: emptyContent,
        triggerAsc: "Sort ASC",
        triggerDesc: "Sort DESC",
        cancelSort: "Cancel sort",
      }}
    />
  )
}

export default EffectiveConfigurationsTable
