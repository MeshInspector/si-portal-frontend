import { useNavigate } from "@tanstack/react-router"
import type { TablePaginationConfig } from "antd"
import { Table } from "antd"
import type { ColumnType, FilterValue, SorterResult } from "antd/es/table/interface"

import DownloadButton from "../../components/DownloadButton"
import HighlightedText from "../../components/HighlightedText"
import type { Configuration } from "../../types/configuration.ts"
import { MOBILE_CARDS_TABLE_CLASS, withMobileLabels } from "../../utils/mobile-table.util.ts"
import { renderScopeTag } from "./effective-shared.tsx"
import ListEmptyState from "./ListEmptyState.tsx"

const SORTABLE_COLS = ["appName", "configName", "version"]

const searchableColumn = (title: string, key: keyof Configuration, highlight: string): ColumnType<Configuration> => ({
  title,
  dataIndex: key,
  key,
  ellipsis: true,
  render: (value: string) => <HighlightedText text={value} highlight={highlight} />,
})

const TABLE_COLUMNS: ColumnType<Configuration>[] = [
  {
    title: "Version",
    dataIndex: "version",
    key: "version",
    width: 120,
  },
  {
    title: "Scope",
    dataIndex: "type",
    key: "type",
    width: 130,
    render: (value: string) => renderScopeTag(value),
  },
  {
    title: "Download",
    key: "downloadUrl",
    render: (_value, record) => <DownloadButton url={record.downloadUrl} filename={record.configName} />,
  },
]

export interface ConfigurationsTableProps {
  data: Configuration[]
  isLoading: boolean
  page: number
  size: number
  total: number
  sortField?: string
  sortOrder?: "ascend" | "descend"
  searchTerm: string
  hasFilters: boolean
  onClearFilters: () => void
  onTableChange: (
    pagination: TablePaginationConfig,
    _filters: Record<string, FilterValue | null>,
    sorter: SorterResult<Configuration> | SorterResult<Configuration>[],
  ) => void
}

const ConfigurationsTable = ({
  data,
  isLoading,
  page,
  size,
  total,
  sortField,
  sortOrder,
  searchTerm,
  hasFilters,
  onClearFilters,
  onTableChange,
}: ConfigurationsTableProps) => {
  const navigate = useNavigate()

  const withState = (col: ColumnType<Configuration>) => {
    if (!SORTABLE_COLS.includes(col.key as string)) return col
    return { ...col, sorter: true, sortOrder: col.key === sortField ? sortOrder : undefined }
  }

  return (
    <Table<Configuration>
      dataSource={data}
      columns={withMobileLabels(
        [
          searchableColumn("App Name", "appName", searchTerm),
          searchableColumn("Config Name", "configName", searchTerm),
          ...TABLE_COLUMNS,
        ].map(withState),
      )}
      rowKey="uid"
      className={MOBILE_CARDS_TABLE_CLASS}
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
      onRow={(record) => ({
        onClick: () => navigate({ to: "/configurations/$uid", params: { uid: record.uid } }),
        style: { cursor: "pointer" },
      })}
      locale={{
        emptyText: <ListEmptyState entity="configurations" hasFilters={hasFilters} onClearFilters={onClearFilters} />,
        triggerAsc: "Sort ASC",
        triggerDesc: "Sort DESC",
        cancelSort: "Cancel sort",
      }}
    />
  )
}

export default ConfigurationsTable
