import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { AutoComplete, Button, Card, Col, Form, Input, Row, Select, Space, Typography } from "antd"
import type { UploadFile } from "antd/es/upload/interface"
import { useEffect, useMemo, useRef, useState } from "react"

import "./styles.css"
import FileUpload from "../../components/FileUpload"
import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { useLatestVersionOptions } from "../../hooks/use-app-versions.hook.ts"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { ConfigurationsApiService } from "../../services"
import { PERMISSION_CODES } from "../../types/auth.ts"
import type { ConfigurationType, CreateConfigurationRequest } from "../../types/configuration.ts"
import { CONFIGURATION_TYPE_LABELS } from "../../utils/customization.util.ts"
import AccountUidSelector from "../ConfigurationsPage/AccountUidSelector.tsx"
import UserUidSelector from "../ConfigurationsPage/UserUidSelector.tsx"

const { Title } = Typography

type FormValues = {
  type: ConfigurationType
  appName: string
  configName: string
  version: string
}

const ConfigurationCreatePage = () => {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { notification } = useNotifications()
  const { hasPermission, hasPermissions, user } = useUserPermissions()
  const { type: urlType } = useSearch({ from: "/configurations/new" })
  const [form] = Form.useForm<FormValues>()
  const [fileList, setFileList] = useState<UploadFile[]>([])
  const [targetAccountUid, setTargetAccountUid] = useState<string | undefined>(() => user.accountUid || undefined)
  const [targetUserUid, setTargetUserUid] = useState<string | undefined>(() => user.userUid || undefined)
  const initializedRef = useRef(false)

  useEffect(() => {
    if (initializedRef.current) return
    if (!user.accountUid && !user.userUid) return
    setTargetAccountUid((prev) => prev ?? user.accountUid ?? undefined)
    setTargetUserUid((prev) => prev ?? user.userUid ?? undefined)
    initializedRef.current = true
  }, [user.accountUid, user.userUid])
  const [fileError, setFileError] = useState<string | null>(null)
  const [targetError, setTargetError] = useState<string | null>(null)

  const isRootAdmin = hasPermission(PERMISSION_CODES.ROOT_ADMIN)
  const canManageAccount = hasPermissions(PERMISSION_CODES.ROOT_ADMIN, PERMISSION_CODES.ACCOUNT_ADMIN)

  const typeOptions = useMemo(() => {
    const options: { value: ConfigurationType; label: string }[] = []
    if (isRootAdmin) options.push({ value: "DEFAULT", label: CONFIGURATION_TYPE_LABELS.DEFAULT })
    if (canManageAccount) options.push({ value: "ACCOUNT", label: CONFIGURATION_TYPE_LABELS.ACCOUNT })
    options.push({ value: "USER", label: CONFIGURATION_TYPE_LABELS.USER })
    return options
  }, [isRootAdmin, canManageAccount])

  const fallbackType: ConfigurationType = isRootAdmin ? "DEFAULT" : canManageAccount ? "ACCOUNT" : "USER"
  const isAllowedType = urlType && typeOptions.some((opt) => opt.value === urlType)
  const defaultType: ConfigurationType = isAllowedType ? (urlType as ConfigurationType) : fallbackType

  const selectedType = Form.useWatch("type", form) ?? defaultType
  const typedAppName = Form.useWatch("appName", form)
  const versionOptions = useLatestVersionOptions([typedAppName])

  const createMutation = useMutation({
    mutationFn: (payload: { request: CreateConfigurationRequest; file: File }) =>
      ConfigurationsApiService.createConfiguration(payload.request, payload.file),
    onSuccess: (result) => {
      notification.success("Configuration created successfully")
      queryClient.invalidateQueries({ queryKey: ["configurations"] })
      navigate({ to: "/configurations/$uid", params: { uid: result.uid } })
    },
    onError: (err) => {
      notification.error(err as Error, "Failed to create configuration")
    },
  })

  const resolveTargetUid = (type: ConfigurationType): string | undefined => {
    if (type === "DEFAULT") return undefined
    if (type === "ACCOUNT") return isRootAdmin ? targetAccountUid : user.accountUid
    return isRootAdmin ? targetUserUid : user.userUid
  }

  const handleSubmit = (values: FormValues) => {
    const file = fileList[0]?.originFileObj as File | undefined
    const targetUid = resolveTargetUid(values.type)
    const missingTarget = values.type !== "DEFAULT" && !targetUid
    setFileError(file ? null : "Please select a file to upload")
    setTargetError(missingTarget ? `Please select a target ${values.type === "ACCOUNT" ? "account" : "user"}` : null)
    if (!file || missingTarget) return
    const request: CreateConfigurationRequest = {
      type: values.type,
      appName: values.appName.trim(),
      configName: values.configName.trim(),
      version: values.version.trim(),
      mimeType: file.type || "application/octet-stream",
    }
    if (values.type === "ACCOUNT" && targetUid) request.accountUid = targetUid
    if (values.type === "USER" && targetUid) request.userUid = targetUid
    createMutation.mutate({ request, file })
  }

  const handleCancel = () => {
    navigate({ to: "/configurations", search: { tab: "configurations" } })
  }

  const showAccountSelector = isRootAdmin && selectedType === "ACCOUNT"
  const showUserSelector = isRootAdmin && selectedType === "USER"

  return (
    <>
      <Row className="config-create-row">
        <Col xs={24} sm={24} md={16} lg={14}>
          <Card
            classNames={{
              root: "config-create-container page-card",
              body: "page-card-body",
            }}
            title={
              <Row justify="start" align="middle">
                <Title level={3} className="page-card-title">
                  Create Configuration
                </Title>
              </Row>
            }
          >
            <Form<FormValues>
              form={form}
              layout="vertical"
              initialValues={{ type: defaultType }}
              onFinish={handleSubmit}
              onValuesChange={(changed) => {
                if ("type" in changed) setTargetError(null)
              }}
              disabled={createMutation.isPending}
            >
              <Form.Item name="type" label="Type" rules={[{ required: true, message: "Type is required" }]}>
                <Select options={typeOptions} />
              </Form.Item>
              {showAccountSelector && (
                <Form.Item
                  label="Account"
                  required
                  validateStatus={targetError ? "error" : undefined}
                  help={targetError ?? undefined}
                >
                  <AccountUidSelector
                    value={targetAccountUid}
                    onSelect={(uid) => {
                      setTargetAccountUid(uid)
                      setTargetError(null)
                    }}
                    onClear={() => setTargetAccountUid(undefined)}
                    prefilledOption={
                      user.accountUid ? { uid: user.accountUid, label: user.accountName || user.accountUid } : undefined
                    }
                  />
                </Form.Item>
              )}
              {showUserSelector && (
                <Form.Item
                  label="User"
                  required
                  validateStatus={targetError ? "error" : undefined}
                  help={targetError ?? undefined}
                >
                  <UserUidSelector
                    value={targetUserUid}
                    onSelect={(uid) => {
                      setTargetUserUid(uid)
                      setTargetError(null)
                    }}
                    onClear={() => setTargetUserUid(undefined)}
                    prefilledOption={
                      user.userUid ? { uid: user.userUid, label: user.userEmail || user.userUid } : undefined
                    }
                  />
                </Form.Item>
              )}
              <Form.Item name="appName" label="App Name" rules={[{ required: true, message: "App name is required" }]}>
                <Input placeholder="SmileInspector" />
              </Form.Item>
              <Form.Item
                name="configName"
                label="Config Name"
                rules={[{ required: true, message: "Config name is required" }]}
              >
                <Input placeholder="AppConfig.json" />
              </Form.Item>
              <Form.Item
                name="version"
                label="Version"
                rules={[
                  { required: true, message: "Version is required" },
                  {
                    pattern: /^\d+\.\d+\.\d+\.\d+$/,
                    message: "Version must be major.minor.patch.build (e.g. 1.0.0.0)",
                  },
                ]}
              >
                <AutoComplete options={versionOptions} showSearch={{ filterOption: false }} placeholder="1.0.0.0" />
              </Form.Item>
              <Form.Item
                label="File"
                required
                validateStatus={fileError ? "error" : undefined}
                help={fileError ?? undefined}
              >
                <FileUpload
                  fileList={fileList}
                  onChange={(list) => {
                    setFileList(list)
                    if (list.length > 0) setFileError(null)
                    const picked = list[0]
                    const currentConfigName = (form.getFieldValue("configName") as string | undefined) ?? ""
                    if (picked?.name && !currentConfigName.trim()) {
                      form.setFieldsValue({ configName: picked.name })
                    }
                  }}
                  onError={setFileError}
                  disabled={createMutation.isPending}
                  hasError={!!fileError}
                />
              </Form.Item>
              <Space wrap className="config-create-footer">
                <Button onClick={handleCancel} disabled={createMutation.isPending}>
                  Cancel
                </Button>
                <Button type="primary" htmlType="submit" loading={createMutation.isPending}>
                  Create
                </Button>
              </Space>
            </Form>
          </Card>
        </Col>
      </Row>
    </>
  )
}

export default ConfigurationCreatePage
