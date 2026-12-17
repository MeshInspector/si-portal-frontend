import { ReloadOutlined } from "@ant-design/icons"
import { useInfiniteQuery } from "@tanstack/react-query"
import { Button, Empty, Select, Space, Table, type TableColumnType, Tag, Typography } from "antd"
import { useEffect, useState } from "react"

import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { WebhookApiService } from "../../services"
import {
  formatWebhookEventType,
  type WebhookDelivery,
  type WebhookDeliveryStatus,
} from "../../types/webhook-configuration.ts"
import { capitalize, formatDateTime } from "../../utils/format-value.util.ts"
import { MOBILE_CARDS_TABLE_CLASS, withMobileLabels } from "../../utils/mobile-table.util.ts"

const { Text } = Typography

const PAGE_SIZE = 50

const STATUS_COLORS: Record<WebhookDeliveryStatus, string> = {
  DELIVERED: "green",
  FAILED: "red",
  REJECTED: "orange",
}

const STATUS_OPTIONS = (Object.keys(STATUS_COLORS) as WebhookDeliveryStatus[]).map((status) => ({
  value: status,
  label: capitalize(status),
}))

const renderLongText = (value: string | null) =>
  value ? (
    <Text ellipsis={{ tooltip: value }} style={{ maxWidth: 240 }}>
      {value}
    </Text>
  ) : (
    "—"
  )

const columns: TableColumnType<WebhookDelivery>[] = [
  {
    title: "Time",
    dataIndex: "createdAt",
    key: "createdAt",
    render: (createdAt: string) => formatDateTime(createdAt, "—"),
  },
  {
    title: "Event type",
    dataIndex: "eventType",
    key: "eventType",
    render: (eventType: string) => formatWebhookEventType(eventType),
  },
  {
    title: "Status",
    dataIndex: "status",
    key: "status",
    render: (status: WebhookDeliveryStatus) => <Tag color={STATUS_COLORS[status]}>{capitalize(status)}</Tag>,
  },
  {
    title: "Attempts",
    dataIndex: "attempts",
    key: "attempts",
    align: "right",
  },
  {
    title: "HTTP",
    dataIndex: "httpStatus",
    key: "httpStatus",
    align: "right",
    render: (httpStatus: number | null) => httpStatus ?? "—",
  },
  {
    title: "Duration (ms)",
    dataIndex: "durationMs",
    key: "durationMs",
    align: "right",
  },
  {
    title: "Error",
    dataIndex: "error",
    key: "error",
    render: renderLongText,
  },
  {
    title: "URL",
    dataIndex: "url",
    key: "url",
    render: renderLongText,
  },
]

interface WebhookDeliveriesProps {
  eventTypes: string[]
}

const WebhookDeliveries = ({ eventTypes }: WebhookDeliveriesProps) => {
  const { notification } = useNotifications()
  const [eventType, setEventType] = useState<string>()
  const [status, setStatus] = useState<WebhookDeliveryStatus>()

  const { data, isLoading, isFetching, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ["webhook-deliveries", eventType, status],
      queryFn: ({ pageParam }) =>
        WebhookApiService.getWebhookDeliveries({ eventType, status, cursor: pageParam ?? undefined, limit: PAGE_SIZE }),
      initialPageParam: null as string | null,
      getNextPageParam: (lastPage) => lastPage.nextCursor,
    })

  useEffect(() => {
    if (error) {
      notification.error(error, "Failed to load webhook deliveries")
    }
  }, [error, notification])

  const deliveries = data?.pages.flatMap((page) => page.items) ?? []

  return (
    <div className="webhook-deliveries">
      <div className="webhook-deliveries-header">
        <div className="webhook-deliveries-title">Deliveries</div>
        <Space wrap>
          <Select
            placeholder="Event type"
            allowClear
            value={eventType}
            onChange={setEventType}
            options={eventTypes.map((value) => ({ value, label: formatWebhookEventType(value) }))}
            className="webhook-deliveries-filter"
          />
          <Select
            placeholder="Status"
            allowClear
            value={status}
            onChange={setStatus}
            options={STATUS_OPTIONS}
            className="webhook-deliveries-filter"
          />
          <Button
            icon={<ReloadOutlined />}
            aria-label="Refresh deliveries"
            loading={isFetching && !isFetchingNextPage}
            onClick={() => refetch()}
          />
        </Space>
      </div>
      <Table<WebhookDelivery>
        dataSource={deliveries}
        columns={withMobileLabels(columns)}
        rowKey="eventId"
        loading={isLoading}
        scroll={{ x: "max-content" }}
        className={`webhooks-table ${MOBILE_CARDS_TABLE_CLASS}`}
        pagination={false}
        locale={{ emptyText: <Empty description="No deliveries yet. Deliveries are kept for 30 days." /> }}
      />
      {hasNextPage && (
        <div className="webhook-deliveries-more">
          <Button onClick={() => fetchNextPage()} loading={isFetchingNextPage}>
            Load more
          </Button>
        </div>
      )}
    </div>
  )
}

export default WebhookDeliveries
