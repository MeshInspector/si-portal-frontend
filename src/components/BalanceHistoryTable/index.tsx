import { useQuery } from "@tanstack/react-query"
import { Link, useNavigate, useSearch } from "@tanstack/react-router"
import { Card, Empty, Table, type TablePaginationConfig, Tag, Typography } from "antd"
import type { FilterValue, SorterResult } from "antd/es/table/interface"
import { useEffect } from "react"

import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { BillingApiService } from "../../services"
import type { BalanceHistoryItem } from "../../types/billing.ts"
import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from "../../types/constants.ts"
import {
  amountClassName,
  formatAmount,
  formatBalance,
  formatOperationType,
  formatSourceType,
} from "../../utils/billing-format.util.ts"
import { MOBILE_CARDS_TABLE_CLASS, withMobileLabels } from "../../utils/mobile-table.util.ts"
import TableSkeleton from "../TableSkeleton/TableSkeleton.tsx"
import "./styles.css"

const { Title } = Typography

const DEFAULT_SORT = "createdAt,desc"

const columns = [
  {
    title: "Date",
    dataIndex: "createdAt",
    key: "createdAt",
    render: (date: string) => new Date(date).toLocaleString(),
    sorter: true,
    ellipsis: true,
  },
  {
    title: "Operation",
    dataIndex: "operationType",
    key: "operationType",
    render: (value: string) => (value ? formatOperationType(value) : "-"),
    ellipsis: true,
  },
  {
    title: "Source",
    dataIndex: "sourceType",
    key: "sourceType",
    render: (value: string) => (value ? <Tag>{formatSourceType(value)}</Tag> : "-"),
  },
  {
    title: "Amount",
    dataIndex: "amountDelta",
    key: "amountDelta",
    align: "right" as const,
    render: (value: number | string) => <span className={amountClassName(value)}>{formatAmount(value)}</span>,
  },
  {
    title: "Balance after",
    dataIndex: "balanceAfter",
    key: "balanceAfter",
    align: "right" as const,
    render: (value: number | string) => formatBalance(value),
  },
  {
    title: "Source Reference",
    dataIndex: "sourceRef",
    key: "sourceRef",
    render: (value: string | null, record: BalanceHistoryItem) => {
      if (!value) return "—"
      if (record.operationType?.toUpperCase().startsWith("CASEEXPORT")) {
        return (
          <Link to="/cases/$code" params={{ code: value }}>
            {value}
          </Link>
        )
      }
      return value
    },
    ellipsis: true,
  },
  {
    title: "Member",
    dataIndex: "actorUserName",
    key: "actorUserName",
    render: (value: string | null) => value || "—",
    ellipsis: true,
  },
]

interface BalanceHistoryTableProps {
  accountUid?: string
}

const renderPlainSourceRef = (value: string | null) => value || "—"

const BalanceHistoryTable = ({ accountUid }: BalanceHistoryTableProps) => {
  const { notification } = useNotifications()
  const navigate = useNavigate()
  const search = useSearch({ strict: false })
  const page = search.page || DEFAULT_PAGE
  const pageSize = search.size || DEFAULT_PAGE_SIZE
  const sort = search.sort || DEFAULT_SORT

  const { data, isLoading, isFetching, error } = useQuery({
    queryKey: ["billing", "usage", "history", accountUid ?? "current", page, pageSize, sort],
    queryFn: () => BillingApiService.getBalanceHistory({ accountUid, page, size: pageSize, sort }),
  })

  useEffect(() => {
    if (error) {
      notification.error(error, "Failed to load credit history")
    }
  }, [error, notification])

  const [sortField, sortDirection] = sort.split(",")
  const sortOrder: "ascend" | "descend" | undefined =
    sortDirection === "desc" ? "descend" : sortDirection === "asc" ? "ascend" : undefined

  const handleTableChange = (
    tablePagination: TablePaginationConfig,
    _filters: Record<string, FilterValue | null>,
    sorter: SorterResult<BalanceHistoryItem> | SorterResult<BalanceHistoryItem>[],
  ) => {
    let nextPage = tablePagination.current || DEFAULT_PAGE
    const nextSize = tablePagination.pageSize || DEFAULT_PAGE_SIZE

    if (nextSize !== pageSize) {
      nextPage = 1
    }

    let nextSort = DEFAULT_SORT
    if (!Array.isArray(sorter) && sorter?.field && sorter.order) {
      const field = sorter.field as string
      const order = sorter.order === "descend" ? "desc" : "asc"
      nextSort = `${field},${order}`
    }

    navigate({
      to: ".",
      search: (prev) => ({
        ...prev,
        page: nextPage,
        size: nextSize,
        sort: nextSort === DEFAULT_SORT ? undefined : nextSort,
      }),
    })
  }

  const visibleColumns = accountUid
    ? columns.map((col) => (col.key === "sourceRef" ? { ...col, render: renderPlainSourceRef } : col))
    : columns

  const sortedColumns = visibleColumns.map((col) => {
    if (!col.sorter) return col
    return {
      ...col,
      sortOrder: col.key === sortField ? sortOrder : undefined,
    }
  })

  return (
    <Card
      classNames={{
        root: "balance-history-card page-card",
        body: "page-card-body",
      }}
      title={
        <Title level={5} className="balance-history-title">
          Transactions
        </Title>
      }
    >
      {isLoading ? (
        <TableSkeleton columns={columns} sortableColumns={["createdAt"]} />
      ) : (
        <Table<BalanceHistoryItem>
          dataSource={data?.items || []}
          columns={withMobileLabels(sortedColumns)}
          rowKey={(record) => `${record.createdAt}-${record.operationType}-${record.amountDelta}`}
          loading={isFetching}
          scroll={{ x: "max-content" }}
          pagination={{
            current: page,
            pageSize,
            total: data?.totalCount ?? 0,
            showSizeChanger: true,
            pageSizeOptions: [10, 25, 50, 100],
          }}
          onChange={handleTableChange}
          showSorterTooltip
          classNames={{
            root: `balance-history-table ${MOBILE_CARDS_TABLE_CLASS}`,
            pagination: {
              root: "page-table-pagination",
            },
          }}
          locale={{
            emptyText: <Empty description="No credit history yet" />,
            triggerAsc: "Sort ASC",
            triggerDesc: "Sort DESC",
            cancelSort: "Cancel sort",
          }}
        />
      )}
    </Card>
  )
}

export default BalanceHistoryTable
