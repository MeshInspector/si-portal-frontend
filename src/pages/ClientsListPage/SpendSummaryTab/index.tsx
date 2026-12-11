import { useQuery } from "@tanstack/react-query"
import { Link, useNavigate, useSearch } from "@tanstack/react-router"
import { Card, Col, Empty, Row, Statistic, Table, Typography } from "antd"
import { useEffect } from "react"

import { useNotifications } from "../../../hooks/use-notifications.hook.ts"
import { BillingApiService } from "../../../services"
import type { ClientSpendItem } from "../../../types/billing.ts"
import { formatBalance } from "../../../utils/billing-format.util.ts"
import { formatDateTime } from "../../../utils/format-value.util.ts"
import ClientTransactionsTable from "./ClientTransactionsTable.tsx"
import "./styles.css"

const { Title } = Typography

const SUMMARY_STALE_TIME_MS = 60_000

const byNumber = (field: keyof ClientSpendItem) => (a: ClientSpendItem, b: ClientSpendItem) =>
  Number(a[field]) - Number(b[field])

const clientColumns = [
  {
    title: "Client",
    dataIndex: "accountName",
    key: "accountName",
    ellipsis: true,
    sorter: (a: ClientSpendItem, b: ClientSpendItem) => a.accountName.localeCompare(b.accountName),
    render: (value: string, record: ClientSpendItem) => (
      <Link
        to="/clients/$accountUid"
        params={{ accountUid: record.accountUid }}
        onClick={(event) => event.stopPropagation()}
      >
        {value}
      </Link>
    ),
  },
  {
    title: "Balance",
    dataIndex: "currentBalance",
    key: "currentBalance",
    align: "right" as const,
    sorter: byNumber("currentBalance"),
    render: formatBalance,
  },
  {
    title: "Spent (all time)",
    dataIndex: "totalSpent",
    key: "totalSpent",
    align: "right" as const,
    sorter: byNumber("totalSpent"),
    render: formatBalance,
  },
  {
    title: "Spent 7d",
    dataIndex: "spentLast7Days",
    key: "spentLast7Days",
    align: "right" as const,
    sorter: byNumber("spentLast7Days"),
    render: formatBalance,
  },
  {
    title: "Spent 30d",
    dataIndex: "spentLast30Days",
    key: "spentLast30Days",
    align: "right" as const,
    sorter: byNumber("spentLast30Days"),
    render: formatBalance,
  },
  {
    title: "Topped up",
    dataIndex: "totalToppedUp",
    key: "totalToppedUp",
    align: "right" as const,
    sorter: byNumber("totalToppedUp"),
    render: formatBalance,
  },
  {
    title: "Last activity",
    dataIndex: "lastActivityAt",
    key: "lastActivityAt",
    sorter: (a: ClientSpendItem, b: ClientSpendItem) =>
      new Date(a.lastActivityAt ?? 0).getTime() - new Date(b.lastActivityAt ?? 0).getTime(),
    render: (value: string | null) => formatDateTime(value, "—"),
  },
]

const SpendSummaryTab = () => {
  const navigate = useNavigate()
  const search = useSearch({ from: "/clients/" })
  const { notification } = useNotifications()

  const {
    data: summary,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["billing", "clients", "summary"],
    queryFn: () => BillingApiService.getClientsSpendSummary(),
    staleTime: SUMMARY_STALE_TIME_MS,
  })

  useEffect(() => {
    if (error) {
      notification.error(error, "Failed to load spend summary")
    }
  }, [error, notification])

  const selectClient = (accountUid?: string) => {
    navigate({
      from: "/clients/",
      to: "/clients",
      search: (prev) => ({ ...prev, accountUid, page: undefined }),
    })
  }

  const clients = summary?.clients ?? []
  const stat = (value: number | string | undefined) => Number(value ?? 0)

  return (
    <div>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={10}>
          <Card size="small" title="Clients" loading={isLoading} className="spend-summary-card">
            <div className="spend-summary-stats">
              <Statistic title="Clients" value={summary?.clientsCount ?? 0} />
              <Statistic title="Active clients (last 30 days)" value={summary?.activeClientsCount ?? 0} />
              <Statistic title="Total client balance" value={stat(summary?.totalBalance)} precision={2} />
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={14}>
          <Card size="small" title="Credits" loading={isLoading} className="spend-summary-card">
            <div className="spend-summary-stats">
              <Statistic title="Total topped up" value={stat(summary?.totalToppedUp)} precision={2} />
              <Statistic title="Total spent" value={stat(summary?.totalSpent)} precision={2} />
              <Statistic title="Spent last 7 days" value={stat(summary?.spentLast7Days)} precision={2} />
              <Statistic title="Spent last 30 days" value={stat(summary?.spentLast30Days)} precision={2} />
            </div>
          </Card>
        </Col>
      </Row>

      <Title level={5} className="spend-summary-section-title">
        By client
      </Title>
      <Table<ClientSpendItem>
        dataSource={clients}
        columns={clientColumns}
        rowKey="accountUid"
        loading={isLoading}
        scroll={{ x: "max-content" }}
        className="spend-summary-clients-table"
        pagination={{ pageSize: 10, hideOnSinglePage: true }}
        rowClassName={(record) => (record.accountUid === search.accountUid ? "spend-summary-row--selected" : "")}
        onRow={(record) => ({
          onClick: () => selectClient(record.accountUid === search.accountUid ? undefined : record.accountUid),
        })}
        locale={{ emptyText: <Empty description="No clients yet" /> }}
      />

      <ClientTransactionsTable clients={clients} onClientChange={selectClient} />
    </div>
  )
}

export default SpendSummaryTab
