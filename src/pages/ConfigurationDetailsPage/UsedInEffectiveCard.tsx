import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import type { TablePaginationConfig } from "antd"
import { Card, Empty, Row, Table, Typography } from "antd"
import type { ColumnType } from "antd/es/table/interface"
import { useEffect, useState } from "react"

import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { EffectiveConfigurationsApiService } from "../../services"
import { PERMISSION_CODES } from "../../types/auth.ts"
import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from "../../types/constants.ts"
import type { EffectiveConfiguration } from "../../types/effective-configuration.ts"
import { renderScopeTag, renderStrategyTag } from "../ConfigurationsPage/effective-shared.tsx"

const { Title, Text } = Typography

const COLUMNS: ColumnType<EffectiveConfiguration>[] = [
  {
    title: "App Name",
    dataIndex: "appName",
    key: "appName",
    ellipsis: true,
    width: 180,
  },
  {
    title: "Config Name",
    dataIndex: "configName",
    key: "configName",
    ellipsis: true,
    width: 180,
  },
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
    width: 140,
    render: (value: string) => renderStrategyTag(value),
  },
  {
    title: "Scope",
    dataIndex: "type",
    key: "scope",
    width: 110,
    render: (value: string) => renderScopeTag(value),
  },
]

interface UsedInEffectiveCardProps {
  configUid: string
}

const UsedInEffectiveCard = ({ configUid }: UsedInEffectiveCardProps) => {
  const navigate = useNavigate()
  const { notification } = useNotifications()
  const { hasPermissions } = useUserPermissions()
  const canList = hasPermissions(PERMISSION_CODES.ROOT_ADMIN, PERMISSION_CODES.ACCOUNT_ADMIN)
  const [page, setPage] = useState(DEFAULT_PAGE)
  const [size, setSize] = useState(DEFAULT_PAGE_SIZE)

  const { data, isLoading, error } = useQuery({
    queryKey: ["effective-configurations", "by-source", configUid, page, size],
    queryFn: () =>
      EffectiveConfigurationsApiService.list({
        sourceUid: configUid,
        page,
        size,
        sort: "modifiedAt,desc",
      }),
    enabled: canList && !!configUid,
  })

  useEffect(() => {
    if (error) notification.error(error as Error, "Failed to load effective usage")
  }, [error, notification])

  const handleTableChange = (pagination: TablePaginationConfig) => {
    const newSize = pagination.pageSize ?? size
    const newPage = pagination.pageSize !== size ? DEFAULT_PAGE : (pagination.current ?? DEFAULT_PAGE)
    if (newSize !== size) setSize(newSize)
    if (newPage !== page) setPage(newPage)
  }

  if (!canList) return null

  const total = data?.totalCount ?? 0

  return (
    <>
      <Row className="used-in-effective-row">
        <Card
          classNames={{
            root: "used-in-effective-container page-card",
            body: "page-card-body",
          }}
          title={
            <Title level={5} className="used-in-effective-title">
              Used in effective configurations <Text type="secondary">({total})</Text>
            </Title>
          }
        >
          <Table<EffectiveConfiguration>
            dataSource={data?.items ?? []}
            columns={COLUMNS}
            rowKey="uid"
            loading={isLoading}
            size="small"
            scroll={{ x: "max-content" }}
            pagination={{
              current: page,
              pageSize: size,
              total,
              showSizeChanger: true,
              hideOnSinglePage: false,
            }}
            onChange={handleTableChange}
            locale={{
              emptyText: <Empty description="Not referenced from any effective configuration yet" />,
            }}
            onRow={(record) => ({
              onClick: () => {
                if (record.uid) navigate({ to: "/configurations/effective/$uid", params: { uid: record.uid } })
              },
              style: { cursor: record.uid ? "pointer" : "default" },
            })}
          />
        </Card>
      </Row>
    </>
  )
}

export default UsedInEffectiveCard
