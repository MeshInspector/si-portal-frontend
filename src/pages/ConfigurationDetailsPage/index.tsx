import { CopyOutlined, DeleteOutlined, UploadOutlined } from "@ant-design/icons"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, useNavigate, useParams } from "@tanstack/react-router"
import { App as AntApp, Button, Card, Col, Form, Modal, Row, Space, Spin, Table, Tag, Tooltip, Typography } from "antd"
import type { ColumnType } from "antd/es/table/interface"
import type { UploadFile } from "antd/es/upload/interface"
import { useEffect, useState } from "react"

import "./styles.css"
import Copyable from "../../components/Copyable"
import CopyLinkButton from "../../components/CopyLinkButton"
import DownloadButton from "../../components/DownloadButton"
import FileUpload from "../../components/FileUpload"
import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { ConfigurationsApiService } from "../../services"
import { PERMISSION_CODES } from "../../types/auth.ts"
import { isNotFoundError } from "../../utils/error.util.ts"
import { renderScopeTag } from "../ConfigurationsPage/effective-shared.tsx"
import { NotFound } from "../NotFound"
import UsedInEffectiveCard from "./UsedInEffectiveCard.tsx"

const { Title, Text } = Typography

const TOUCH_COPYABLE_KEYS = ["configName", "accountUid", "userUid", "checksum"]

type ConfigurationFieldRow = {
  key: string
  field: string
  value: string | null
  copyable: boolean
  render?: "tag" | "download"
}

const ConfigurationDetailsPage = () => {
  const { modal } = AntApp.useApp()
  const { uid } = useParams({ strict: false }) as { uid: string }
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { notification } = useNotifications()
  const { hasPermission, hasPermissions } = useUserPermissions()
  const isRootAdmin = hasPermission(PERMISSION_CODES.ROOT_ADMIN)

  const {
    data: config,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["configuration", uid],
    queryFn: () => ConfigurationsApiService.getConfiguration(uid),
    enabled: !!uid,
    retry: (failureCount, err) => !isNotFoundError(err) && failureCount < 3,
  })

  const isNotFound = isNotFoundError(error)

  useEffect(() => {
    if (error && !isNotFound) notification.error(error as Error, "Failed to load configuration")
  }, [error, isNotFound, notification])

  const [updateOpen, setUpdateOpen] = useState(false)
  const isPresetMember = Boolean(config?.configurationSetUid)
  const presetHint = isPresetMember ? "Managed by a customization preset — edit it there" : undefined

  const [uploadList, setUploadList] = useState<UploadFile[]>([])
  const [uploadError, setUploadError] = useState<string | null>(null)

  const deleteMutation = useMutation({
    mutationFn: () => ConfigurationsApiService.deleteConfiguration(uid),
    onSuccess: () => {
      notification.success("Configuration deleted successfully")
      queryClient.invalidateQueries({ queryKey: ["configurations"] })
      navigate({ to: "/configurations", search: { tab: "configurations" } })
    },
    onError: (err) => {
      notification.error(err as Error, "Failed to delete configuration")
    },
  })

  const updateMutation = useMutation({
    mutationFn: (file: File) =>
      ConfigurationsApiService.updateConfiguration(uid, file, file.type || "application/octet-stream"),
    onSuccess: () => {
      notification.success("Configuration file updated successfully")
      queryClient.invalidateQueries({ queryKey: ["configurations"] })
      queryClient.invalidateQueries({ queryKey: ["configuration", uid] })
      setUpdateOpen(false)
      setUploadList([])
      setUploadError(null)
    },
    onError: (err) => {
      notification.error(err as Error, "Failed to update configuration")
    },
  })

  const copyToAccountMutation = useMutation({
    // A user-scoped row carries the account its owner belongs to, and that is where the copy lands
    mutationFn: () => ConfigurationsApiService.copyConfiguration(uid, { type: "ACCOUNT" }),
    onSuccess: (copy) => {
      notification.success("Configuration copied to the account")
      queryClient.invalidateQueries({ queryKey: ["configurations"] })
      navigate({ to: "/configurations/$uid", params: { uid: copy.uid } })
    },
    onError: (err) => {
      notification.error(err as Error, "Failed to copy configuration to the account")
    },
  })

  const canCopyToAccount =
    config?.type === "user" && hasPermissions(PERMISSION_CODES.ROOT_ADMIN, PERMISSION_CODES.ACCOUNT_ADMIN)

  const handleCopyToAccount = () => {
    modal.confirm({
      title: "Copy to the account",
      content: `This copies ${config?.configName} to the account level, where it applies to everyone in the account unless their own configuration overrides it. The user configuration stays as it is.`,
      okText: "Copy",
      cancelText: "Cancel",
      onOk: () => copyToAccountMutation.mutateAsync(),
    })
  }

  const handleOpenUpdate = () => {
    setUploadList([])
    setUploadError(null)
    setUpdateOpen(true)
  }

  const handleCloseUpdate = () => {
    if (updateMutation.isPending) return
    setUpdateOpen(false)
    setUploadList([])
    setUploadError(null)
  }

  const handleConfirmUpdate = () => {
    const file = uploadList[0]?.originFileObj as File | undefined
    if (!file) {
      setUploadError("Please select a file to upload")
      return
    }
    updateMutation.mutate(file)
  }

  const handleDelete = () => {
    modal.confirm({
      title: "Delete configuration",
      content: "Are you sure you want to delete this configuration?",
      okText: "Yes",
      okButtonProps: { danger: true },
      cancelText: "No",
      onOk: () => deleteMutation.mutateAsync(),
    })
  }

  const rows: ConfigurationFieldRow[] = config
    ? [
        { key: "type", field: "Type", value: config.type, copyable: false, render: "tag" },
        { key: "appName", field: "App Name", value: config.appName, copyable: true },
        { key: "configName", field: "Config Name", value: config.configName, copyable: true },
        { key: "version", field: "Version", value: config.version, copyable: true },
        ...(isRootAdmin
          ? [
              { key: "accountUid", field: "Account UID", value: config.accountUid, copyable: true },
              { key: "userUid", field: "User UID", value: config.userUid, copyable: true },
            ]
          : []),
        { key: "mimeType", field: "MIME Type", value: config.mimeType, copyable: true },
        { key: "checksum", field: "Checksum", value: config.checksum, copyable: true },
        { key: "downloadUrl", field: "Download", value: config.downloadUrl, copyable: false, render: "download" },
      ]
    : []

  const columns: ColumnType<ConfigurationFieldRow>[] = [
    {
      dataIndex: "field",
      key: "field",
      width: 140,
      render: (text: string) => <Text strong>{text}</Text>,
    },
    {
      dataIndex: "value",
      key: "value",
      render: (value: string | null, record: ConfigurationFieldRow) => {
        if (value == null || value === "") {
          return <span className="config-value-noncopyable">-</span>
        }
        if (record.render === "tag") {
          return renderScopeTag(value)
        }
        if (record.render === "download") {
          return <DownloadButton url={value} filename={config?.configName ?? "configuration"} />
        }
        if (record.copyable) {
          return <Copyable value={value}>{value}</Copyable>
        }
        return <span className="config-value-noncopyable">{value}</span>
      },
    },
  ]

  return (
    <>
      {isLoading ? (
        <div className="config-page-loading">
          <Spin size="large" />
        </div>
      ) : isNotFound ? (
        <NotFound
          title="Configuration not found"
          subTitle="The configuration you're looking for doesn't exist or has been deleted."
        />
      ) : !config ? null : (
        <>
          <Row className="config-details-row">
            <Col span={24}>
              <Card
                classNames={{
                  root: "config-container page-card",
                  body: "page-card-body",
                }}
                title={
                  <Row justify="start" align="middle">
                    <Title level={3} className="page-card-title">
                      Configuration:{" "}
                      <Copyable value={`${config.appName}/${config.configName}`}>
                        {config.appName} / {config.configName}
                      </Copyable>
                      <span className="page-card-title-meta">
                        {renderScopeTag(config.type)}
                        <Tag className="page-card-title-version">v{config.version}</Tag>
                      </span>
                    </Title>
                  </Row>
                }
                extra={
                  <Space>
                    <CopyLinkButton />
                  </Space>
                }
              >
                <Table<ConfigurationFieldRow>
                  dataSource={rows}
                  columns={columns}
                  rowKey="key"
                  pagination={false}
                  showHeader={false}
                  size="small"
                  tableLayout="fixed"
                  rowClassName={(record) => (TOUCH_COPYABLE_KEYS.includes(record.key) ? "copy-on-touch" : "")}
                />
                <Space wrap className="config-card-footer-container">
                  <Tooltip title={presetHint}>
                    <Button
                      icon={<UploadOutlined />}
                      onClick={handleOpenUpdate}
                      disabled={isPresetMember || deleteMutation.isPending}
                    >
                      Replace file
                    </Button>
                  </Tooltip>
                  {canCopyToAccount && (
                    <Button
                      icon={<CopyOutlined />}
                      onClick={handleCopyToAccount}
                      loading={copyToAccountMutation.isPending}
                    >
                      Copy to account
                    </Button>
                  )}
                  <Tooltip title={presetHint}>
                    <Button
                      danger
                      icon={<DeleteOutlined />}
                      onClick={handleDelete}
                      disabled={isPresetMember}
                      loading={deleteMutation.isPending}
                    >
                      Delete
                    </Button>
                  </Tooltip>
                </Space>
                {isPresetMember && (
                  <Link to="/configurations/presets/$uid" params={{ uid: config.configurationSetUid as string }}>
                    Open the preset
                  </Link>
                )}
              </Card>
            </Col>
          </Row>
          <UsedInEffectiveCard configUid={uid} />
        </>
      )}
      <Modal
        title="Replace configuration file"
        open={updateOpen}
        onCancel={handleCloseUpdate}
        onOk={handleConfirmUpdate}
        okText="Replace"
        confirmLoading={updateMutation.isPending}
        cancelButtonProps={{ disabled: updateMutation.isPending }}
        maskClosable={!updateMutation.isPending}
        destroyOnHidden
      >
        <Form layout="vertical">
          <Form.Item
            label="File"
            required
            validateStatus={uploadError ? "error" : undefined}
            help={uploadError ?? undefined}
          >
            <FileUpload
              fileList={uploadList}
              onChange={(list) => {
                setUploadList(list)
                if (list.length > 0) setUploadError(null)
              }}
              onError={setUploadError}
              disabled={updateMutation.isPending}
              hasError={!!uploadError}
            />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}

export default ConfigurationDetailsPage
