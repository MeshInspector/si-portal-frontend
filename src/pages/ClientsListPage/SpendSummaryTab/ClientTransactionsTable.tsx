import { useQuery } from "@tanstack/react-query"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { Card, Empty, Segmented, Select, Space, Table, type TablePaginationConfig, Tag, Typography } from "antd"
import type { FilterValue, SorterResult } from "antd/es/table/interface"
import { useEffect } from "react"

import { useNotifications } from "../../../hooks/use-notifications.hook.ts"
import { BillingApiService } from "../../../services"
import type { ClientSpendItem, ClientTransactionItem, ClientTransactionType } from "../../../types/billing.ts"
import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from "../../../types/constants.ts"
import {
  amountClassName,
  formatAmount,
  formatBalance,
  formatOperationType,
  formatSourceType,
} from "../../../utils/billing-format.util.ts"
import "../../../components/BalanceHistoryTable/styles.css"

const { Title } = Typography

const DEFAULT_SORT = "createdAt,desc"
const ALL_TYPES = "ALL"

const TYPE_OPTIONS = [
  { label: "All", value: ALL_TYPES },
  { label: "Spending", value: "SPENDING" },
  { label: "Top-ups", value: "TOP_UP" },
]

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
    title: "Client",
    dataIndex: "accountName",
    key: "accountName",
    ellipsis: true,
  },
  {
    title: "Operation",
    dataIndex: "operationType",
    key: "operationType",
    render: (value: string) => (value ? formatOperationType(value) : "—"),
    ellipsis: true,
  },
  {
    title: "Source",
    dataIndex: "sourceType",
    key: "sourceType",
    render: (value: string) => (value ? <Tag>{formatSourceType(value)}</Tag> : "—"),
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
    render: formatBalance,
  },
  {
    title: "Case / Reference",
    dataIndex: "sourceRef",
    key: "sourceRef",
    render: (value: string | null) => value || "—",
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

interface ClientTransactionsTableProps {
  clients: ClientSpendItem[]
  onClientChange: (accountUid?: string) => void
}

const ClientTransactionsTable = ({ clients, onClientChange }: ClientTransactionsTableProps) => {
  const navigate = useNavigate()
  const search = useSearch({ from: "/clients/" })
  const { notification } = useNotifications()

  const page = search.page || DEFAULT_PAGE
  const pageSize = search.size || DEFAULT_PAGE_SIZE
  const sort = search.sort || DEFAULT_SORT
  const accountUid = search.accountUid
  const transactionType = search.transactionType

  const { data, isLoading, isFetching, error } = useQuery({
    queryKey: [
      "billing",
      "clients",
      "transactions",
      accountUid ?? "all",
      transactionType ?? ALL_TYPES,
      page,
      pageSize,
      sort,
    ],
    queryFn: () => BillingApiService.getClientTransactions({ accountUid, transactionType, page, size: pageSize, sort }),
  })

  useEffect(() => {
    if (error) {
      notification.error(error, "Failed to load transactions")
    }
  }, [error, notification])

  const [sortField, sortDirection] = sort.split(",")
  const sortOrder: "ascend" | "descend" | undefined =
    sortDirection === "desc" ? "descend" : sortDirection === "asc" ? "ascend" : undefined

  const sortedColumns = columns.map((col) =>
    col.sorter ? { ...col, sortOrder: col.key === sortField ? sortOrder : undefined } : col,
  )

  const handleTypeChange = (value: string) => {
    navigate({
      from: "/clients/",
      to: "/clients",
      search: (prev) => ({
        ...prev,
        transactionType: value === ALL_TYPES ? undefined : (value as ClientTransactionType),
        page: undefined,
      }),
    })
  }

  const handleTableChange = (
    tablePagination: TablePaginationConfig,
    _filters: Record<string, FilterValue | null>,
    sorter: SorterResult<ClientTransactionItem> | SorterResult<ClientTransactionItem>[],
  ) => {
    let nextPage = tablePagination.current || DEFAULT_PAGE
    const nextSize = tablePagination.pageSize || DEFAULT_PAGE_SIZE
    if (nextSize !== pageSize) nextPage = DEFAULT_PAGE

    let nextSort = DEFAULT_SORT
    if (!Array.isArray(sorter) && sorter?.field && sorter.order) {
      nextSort = `${sorter.field as string},${sorter.order === "descend" ? "desc" : "asc"}`
    }

    navigate({
      from: "/clients/",
      to: "/clients",
      search: (prev) => ({
        ...prev,
        page: nextPage,
        size: nextSize,
        sort: nextSort === DEFAULT_SORT ? undefined : nextSort,
      }),
    })
  }

  return (
    <Card
      classNames={{ root: "balance-history-card page-card", body: "page-card-body" }}
      title={
        <Title level={5} className="balance-history-title">
          Transactions
        </Title>
      }
    >
      <Space wrap className="client-transactions-filters">
        <Select
          allowClear
          showSearch={{ optionFilterProp: "label" }}
          placeholder="All clients"
          className="client-transactions-client-select"
          value={accountUid}
          onChange={(value?: string) => onClientChange(value)}
          options={clients.map((client) => ({ label: client.accountName, value: client.accountUid }))}
        />
        <Segmented options={TYPE_OPTIONS} value={transactionType ?? ALL_TYPES} onChange={handleTypeChange} />
      </Space>
      <Table<ClientTransactionItem>
        dataSource={data?.items ?? []}
        columns={sortedColumns}
        rowKey="id"
        loading={isLoading || isFetching}
        scroll={{ x: "max-content" }}
        pagination={{
          current: page,
          pageSize,
          total: data?.totalCount ?? 0,
          showSizeChanger: true,
          pageSizeOptions: [10, 25, 50, 100],
        }}
        onChange={handleTableChange}
        classNames={{ pagination: { root: "page-table-pagination" } }}
        locale={{
          emptyText: <Empty description="No transactions yet" />,
          triggerAsc: "Sort ASC",
          triggerDesc: "Sort DESC",
          cancelSort: "Cancel sort",
        }}
      />
    </Card>
  )
}

export default ClientTransactionsTable
