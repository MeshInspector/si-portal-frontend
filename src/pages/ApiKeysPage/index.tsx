import { DeleteOutlined, EyeInvisibleOutlined, EyeOutlined, PlusOutlined } from "@ant-design/icons"
import { App as AntApp, Button, Empty, Grid, Modal, Table, Tooltip, Typography } from "antd"
import { useState } from "react"

import "./styles.css"
import Copyable from "../../components/Copyable"
import { useApiKeys } from "../../hooks/use-api-keys.hook.ts"
import { type ApiKeySummary, MAX_API_KEYS_PER_ACCOUNT } from "../../types/api-key.ts"
import { formatDateTimeFromMillis } from "../../utils/format-value.util.ts"
import { MOBILE_CARDS_TABLE_CLASS, withMobileLabels } from "../../utils/mobile-table.util.ts"
import OrganizationTabsCard from "../OrganizationPage/OrganizationTabsCard.tsx"
import ApiUsageGuide from "./ApiUsageGuide.tsx"

const { Paragraph } = Typography

const ApiKeysPage = () => {
  const { modal } = AntApp.useApp()
  const screens = Grid.useBreakpoint()
  const isMobile = screens.md === false
  const [revealedKeys, setRevealedKeys] = useState<Record<string, string>>({})
  const [revealingApiKeyId, setRevealingApiKeyId] = useState<string | null>(null)
  const [deletingApiKeyId, setDeletingApiKeyId] = useState<string | null>(null)
  const [createdApiKey, setCreatedApiKey] = useState<string | null>(null)

  const { apiKeys, isLoading, isFetching, createApiKeyMutation, deleteApiKeyMutation, revealApiKeyMutation } =
    useApiKeys()

  const isLimitReached = apiKeys.length >= MAX_API_KEYS_PER_ACCOUNT

  const handleCreateApiKey = () => {
    createApiKeyMutation.mutate(undefined, {
      onSuccess: (apiKey) => {
        setRevealedKeys((previous) => ({ ...previous, [apiKey.apiKeyId]: apiKey.apiKey }))
        setCreatedApiKey(apiKey.apiKey)
      },
    })
  }

  const handleToggleReveal = (apiKeyId: string) => {
    if (revealedKeys[apiKeyId]) {
      setRevealedKeys((previous) => {
        const { [apiKeyId]: _hidden, ...rest } = previous
        return rest
      })
      return
    }

    setRevealingApiKeyId(apiKeyId)
    revealApiKeyMutation.mutate(apiKeyId, {
      onSuccess: (apiKey) => setRevealedKeys((previous) => ({ ...previous, [apiKeyId]: apiKey.apiKey })),
      onSettled: () => setRevealingApiKeyId(null),
    })
  }

  const handleDeleteApiKey = (apiKey: ApiKeySummary) => {
    modal.confirm({
      title: "Delete API key",
      content: `Are you sure you want to delete ${apiKey.maskedKey}? Integrations using this key will stop working immediately.`,
      okText: "Yes",
      okButtonProps: { danger: true },
      cancelText: "No",
      onOk: () => {
        setDeletingApiKeyId(apiKey.apiKeyId)
        deleteApiKeyMutation.mutate(apiKey.apiKeyId, {
          onSettled: () => setDeletingApiKeyId(null),
          onSuccess: () =>
            setRevealedKeys((previous) => {
              const { [apiKey.apiKeyId]: _deleted, ...rest } = previous
              return rest
            }),
        })
      },
    })
  }

  const columns = [
    {
      title: "Created",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (createdAt: number) => formatDateTimeFromMillis(createdAt),
    },
    {
      title: "Key",
      dataIndex: "maskedKey",
      key: "maskedKey",
      render: (maskedKey: string, record: ApiKeySummary) => {
        const revealedKey = revealedKeys[record.apiKeyId]

        return (
          <span className="api-keys-value">
            {revealedKey ? <Copyable value={revealedKey} /> : <span className="api-keys-masked">{maskedKey}</span>}
            <Tooltip title={revealedKey ? "Hide key" : "Show key"}>
              <Button
                type="text"
                size="small"
                aria-label={revealedKey ? "Hide key" : "Show key"}
                loading={revealingApiKeyId === record.apiKeyId}
                icon={revealedKey ? <EyeInvisibleOutlined /> : <EyeOutlined />}
                onClick={() => handleToggleReveal(record.apiKeyId)}
              />
            </Tooltip>
          </span>
        )
      },
    },
    {
      title: "Expires",
      dataIndex: "expireAt",
      key: "expireAt",
      render: (expireAt: number | null) => formatDateTimeFromMillis(expireAt, "Never"),
    },
    {
      title: "",
      key: "actions",
      align: "right" as const,
      render: (_: unknown, record: ApiKeySummary) => (
        <Button
          type="text"
          danger
          aria-label="Delete API key"
          loading={deletingApiKeyId === record.apiKeyId}
          icon={<DeleteOutlined />}
          onClick={() => handleDeleteApiKey(record)}
        />
      ),
    },
  ]

  return (
    <>
      <OrganizationTabsCard
        action={
          <Tooltip
            title={isLimitReached ? `An organization can have at most ${MAX_API_KEYS_PER_ACCOUNT} API keys` : undefined}
          >
            <Button
              icon={<PlusOutlined />}
              disabled={isLimitReached}
              loading={createApiKeyMutation.isPending}
              onClick={handleCreateApiKey}
              size={isMobile ? "large" : undefined}
              aria-label="Create API key"
            >
              {isMobile ? null : "Create API key"}
            </Button>
          </Tooltip>
        }
      >
        <ApiUsageGuide />
        <Table<ApiKeySummary>
          dataSource={apiKeys}
          columns={withMobileLabels(columns)}
          rowKey="apiKeyId"
          rowClassName="copy-on-touch"
          loading={isLoading || isFetching}
          scroll={{ x: "max-content" }}
          className={`api-keys-table ${MOBILE_CARDS_TABLE_CLASS}`}
          pagination={false}
          locale={{ emptyText: <Empty description="No API keys yet" /> }}
        />
      </OrganizationTabsCard>
      <Modal
        open={!!createdApiKey}
        title="API key created"
        onCancel={() => setCreatedApiKey(null)}
        onOk={() => setCreatedApiKey(null)}
        cancelButtonProps={{ style: { display: "none" } }}
        okText="Done"
      >
        <Paragraph>Use this key to issue access tokens for the API. You can always look it up again here.</Paragraph>
        <Copyable value={createdApiKey} />
      </Modal>
    </>
  )
}

export default ApiKeysPage
