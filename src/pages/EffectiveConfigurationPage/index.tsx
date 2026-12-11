import { DeleteOutlined } from "@ant-design/icons"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate, useParams, useSearch } from "@tanstack/react-router"
import { App as AntApp, Button, Card, Col, Collapse, Empty, Row, Space, Spin, Table, Tag, Typography } from "antd"
import type { ColumnType } from "antd/es/table/interface"
import { useEffect, useMemo } from "react"

import "./styles.css"
import Copyable from "../../components/Copyable"
import CopyLinkButton from "../../components/CopyLinkButton"
import DownloadButton from "../../components/DownloadButton"
import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { EffectiveConfigurationsApiService } from "../../services"
import { PERMISSION_CODES } from "../../types/auth.ts"
import type { EffectiveConfigurationSource } from "../../types/effective-configuration.ts"
import { isNotFoundError } from "../../utils/error.util.ts"
import { formatDateTime } from "../../utils/format-value.util.ts"
import {
  renderScopeTag,
  renderStrategyTag,
  SOURCE_COLUMNS,
  sortSources,
} from "../ConfigurationsPage/effective-shared.tsx"
import { NotFound } from "../NotFound"

const { Title, Text } = Typography

type KvRender = "scope" | "strategy" | "date"

type KvRow = {
  key: string
  field: string
  value: string | null
  copyable: boolean
  render?: KvRender
}

const renderKvValue = (value: string | null, record: KvRow) => {
  if (value == null || value === "") {
    return <span className="effective-value-empty">—</span>
  }
  if (record.render === "scope") {
    return renderScopeTag(value)
  }
  if (record.render === "strategy") {
    return renderStrategyTag(value)
  }
  if (record.render === "date") {
    const formatted = formatDateTime(value)
    return <Copyable value={formatted}>{formatted}</Copyable>
  }
  if (record.copyable) {
    return <Copyable value={value}>{value}</Copyable>
  }
  return <span>{value}</span>
}

const kvColumns: ColumnType<KvRow>[] = [
  {
    dataIndex: "field",
    key: "field",
    width: 200,
    render: (text: string) => <Text strong>{text}</Text>,
  },
  {
    dataIndex: "value",
    key: "value",
    render: (value: string | null, record: KvRow) => renderKvValue(value, record),
  },
]

const EffectiveConfigurationPage = () => {
  const { modal } = AntApp.useApp()
  const params = useParams({ strict: false }) as {
    uid?: string
    appName?: string
    configName?: string
  }
  const search = useSearch({ strict: false }) as { version?: string; userUid?: string }
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { notification } = useNotifications()
  const { hasPermission, hasPermissions } = useUserPermissions()
  const canManage = hasPermissions(PERMISSION_CODES.ROOT_ADMIN, PERMISSION_CODES.ACCOUNT_ADMIN)
  const isRootAdmin = hasPermission(PERMISSION_CODES.ROOT_ADMIN)

  const byUid = params.uid
  const byName =
    !byUid && params.appName && params.configName && search.version
      ? {
          appName: params.appName,
          configName: params.configName,
          version: search.version,
          userUid: search.userUid,
        }
      : undefined

  const { data, isLoading, error } = useQuery({
    queryKey: byUid
      ? ["effective-configuration", "by-uid", byUid]
      : [
          "effective-configuration",
          "by-name",
          byName?.appName,
          byName?.configName,
          byName?.version,
          byName?.userUid ?? null,
        ],
    queryFn: () =>
      byUid
        ? EffectiveConfigurationsApiService.getByUid(byUid)
        : EffectiveConfigurationsApiService.getByName({
            appName: byName!.appName,
            configName: byName!.configName,
            maxVersion: byName!.version,
            userUid: byName!.userUid,
          }),
    enabled: !!byUid || !!byName,
    retry: (failureCount, err) => !isNotFoundError(err) && failureCount < 3,
  })

  const isNotFound = isNotFoundError(error) || (!byUid && !byName)

  useEffect(() => {
    if (error && !isNotFoundError(error)) notification.error(error as Error, "Failed to load effective configuration")
  }, [error, notification])

  const deleteableUid = data?.uid ?? null
  const canDelete = canManage && !!deleteableUid

  const deleteMutation = useMutation({
    mutationFn: () => EffectiveConfigurationsApiService.deleteByUid(deleteableUid as string),
    onSuccess: () => {
      notification.success("Effective configuration deleted")
      queryClient.invalidateQueries({ queryKey: ["effective-configurations"] })
      queryClient.invalidateQueries({ queryKey: ["effective-configuration"] })
      navigate({ to: "/configurations", search: { tab: "effective" } })
    },
    onError: (err) => {
      notification.error(err as Error, "Failed to delete effective configuration")
    },
  })

  const handleDelete = () => {
    if (!deleteableUid) return
    modal.confirm({
      title: "Delete effective configuration",
      content: "This removes the cached effective row. The next consumer request will recompute and recache it.",
      okText: "Yes",
      okButtonProps: { danger: true },
      cancelText: "No",
      onOk: () => deleteMutation.mutateAsync(),
    })
  }

  const sortedSources = useMemo(() => (data ? sortSources(data.sources) : []), [data])

  const overviewRows = useMemo<KvRow[]>(
    () =>
      data
        ? [
            { key: "appName", field: "App Name", value: data.appName, copyable: true },
            { key: "configName", field: "Config Name", value: data.configName, copyable: true },
            {
              key: "requestedMaxVersion",
              field: "Version",
              value: data.requestedMaxVersion,
              copyable: true,
            },
            { key: "mimeType", field: "MIME Type", value: data.mimeType, copyable: true },
            { key: "modifiedAt", field: "Modified", value: data.modifiedAt, copyable: false, render: "date" },
            ...(isRootAdmin && data.targetAccountUid
              ? [
                  {
                    key: "targetAccountUid",
                    field: "Target Account UID",
                    value: data.targetAccountUid,
                    copyable: true,
                  },
                ]
              : []),
            ...(isRootAdmin && data.targetUserUid
              ? [
                  {
                    key: "targetUserUid",
                    field: "Target User UID",
                    value: data.targetUserUid,
                    copyable: true,
                  },
                ]
              : []),
          ]
        : [],
    [data, isRootAdmin],
  )

  const technicalRows = useMemo<KvRow[]>(
    () =>
      data
        ? [
            { key: "uid", field: "UID", value: data.uid, copyable: true },
            {
              key: "strategy",
              field: "Strategy",
              value: data.strategy,
              copyable: true,
            },
            {
              key: "strategyVersion",
              field: "Strategy version",
              value: String(data.strategyVersion),
              copyable: false,
            },
            {
              key: "mergeInputHash",
              field: "Merge input hash",
              value: data.mergeInputHash,
              copyable: true,
            },
            { key: "checksum", field: "Checksum", value: data.checksum, copyable: true },
            { key: "createdAt", field: "Created", value: data.createdAt, copyable: false, render: "date" },
          ]
        : [],
    [data],
  )

  return (
    <>
      {isLoading ? (
        <div className="effective-page-loading">
          <Spin size="large" />
        </div>
      ) : isNotFound ? (
        <NotFound
          title="Effective configuration not found"
          subTitle="The effective configuration you're looking for doesn't exist or has been deleted."
          homeLabel="Back to list"
          homeTo="/configurations"
        />
      ) : !data ? null : (
        <>
          <Row className="effective-details-row">
            <Col span={24}>
              <Card
                classNames={{
                  root: "effective-container page-card",
                  body: "page-card-body",
                }}
                title={
                  <Row justify="start" align="middle">
                    <Title className="page-card-title" level={3}>
                      Effective:{" "}
                      <Copyable value={`${data.appName}/${data.configName}`}>
                        {data.appName} / {data.configName}
                      </Copyable>
                      <span className="page-card-title-meta">
                        {renderScopeTag(data.type)}
                        {renderStrategyTag(data.strategy)}
                        {data.requestedMaxVersion && (
                          <Tag className="page-card-title-version">v{data.requestedMaxVersion}</Tag>
                        )}
                      </span>
                    </Title>
                  </Row>
                }
                extra={
                  <Space>
                    <CopyLinkButton
                      url={data.downloadUrl}
                      title="Copy download URL to clipboard"
                      successMessage="Download URL copied to clipboard"
                    />
                    <DownloadButton url={data.downloadUrl} filename={data.configName} type="primary" size="middle" />
                  </Space>
                }
              >
                <Table<KvRow>
                  dataSource={overviewRows}
                  columns={kvColumns}
                  rowKey="key"
                  pagination={false}
                  showHeader={false}
                  size="small"
                />

                {isRootAdmin && (
                  <Collapse
                    ghost
                    expandIconPlacement="end"
                    className="effective-tech-collapse"
                    items={[
                      {
                        key: "tech",
                        label: (
                          <Title level={5} type="secondary" className="effective-tech-title">
                            Technical details
                          </Title>
                        ),
                        children: (
                          <Table<KvRow>
                            dataSource={technicalRows}
                            columns={kvColumns}
                            rowKey="key"
                            pagination={false}
                            showHeader={false}
                            size="small"
                          />
                        ),
                      },
                    ]}
                  />
                )}

                {canDelete && (
                  <Space wrap className="effective-card-footer-container">
                    <Button danger icon={<DeleteOutlined />} onClick={handleDelete} loading={deleteMutation.isPending}>
                      Delete
                    </Button>
                  </Space>
                )}
              </Card>
            </Col>
          </Row>

          <Row className="effective-sources-row">
            <Col span={24}>
              <Card
                classNames={{
                  root: "effective-sources-card page-card",
                  body: "page-card-body",
                }}
                title={
                  <Title level={5} className="effective-sources-card-title">
                    Sources <Text type="secondary">({sortedSources.length})</Text>
                  </Title>
                }
              >
                <Table<EffectiveConfigurationSource>
                  columns={SOURCE_COLUMNS}
                  dataSource={sortedSources}
                  rowKey="uid"
                  pagination={false}
                  size="small"
                  scroll={{ x: "max-content" }}
                  locale={{ emptyText: <Empty description="No sources" /> }}
                  onRow={(source) => ({
                    onClick: () => navigate({ to: "/configurations/$uid", params: { uid: source.uid } }),
                    style: { cursor: "pointer" },
                  })}
                />
              </Card>
            </Col>
          </Row>
        </>
      )}
    </>
  )
}

export default EffectiveConfigurationPage
