import { DeleteOutlined, EyeInvisibleOutlined, EyeOutlined, PlusOutlined, SendOutlined } from "@ant-design/icons"
import { App as AntApp, Button, Empty, Modal, Space, Table, Tooltip, Typography } from "antd"
import { useState } from "react"

import "./styles.css"
import Copyable from "../../components/Copyable"
import { useWebhookConfigurations } from "../../hooks/use-webhook-configurations.hook.ts"
import {
  formatWebhookEventType,
  type WebhookConfiguration,
  type WebhookConfigurationSummary,
} from "../../types/webhook-configuration.ts"
import { formatDateTime } from "../../utils/format-value.util.ts"
import { MOBILE_CARDS_TABLE_CLASS, withMobileLabels } from "../../utils/mobile-table.util.ts"
import OrganizationTabsCard from "../OrganizationPage/OrganizationTabsCard.tsx"
import AddWebhookModal, { type AddWebhookFormValues } from "./AddWebhookModal.tsx"
import WebhookDeliveries from "./WebhookDeliveries.tsx"

const { Paragraph, Text } = Typography

const WebhookConfigurationsPage = () => {
  const { modal } = AntApp.useApp()
  const [revealedTokens, setRevealedTokens] = useState<Record<string, string>>({})
  const [revealingEventType, setRevealingEventType] = useState<string | null>(null)
  const [deletingEventType, setDeletingEventType] = useState<string | null>(null)
  const [testingEventType, setTestingEventType] = useState<string | null>(null)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [savedWebhook, setSavedWebhook] = useState<WebhookConfiguration | null>(null)

  const {
    webhookConfigurations,
    eventTypes,
    isLoading,
    isFetching,
    saveWebhookMutation,
    deleteWebhookMutation,
    revealWebhookTokenMutation,
    testWebhookMutation,
  } = useWebhookConfigurations()

  const configuredEventTypes = new Set(webhookConfigurations.map((webhook) => webhook.eventType))
  const availableEventTypes = eventTypes.filter((eventType) => !configuredEventTypes.has(eventType))
  const isEverythingConfigured = eventTypes.length > 0 && availableEventTypes.length === 0

  const forgetToken = (eventType: string) =>
    setRevealedTokens((previous) => {
      const { [eventType]: _forgotten, ...rest } = previous
      return rest
    })

  const handleSave = (values: AddWebhookFormValues) => {
    saveWebhookMutation.mutate(values, {
      onSuccess: (webhook) => {
        setIsAddModalOpen(false)
        setRevealedTokens((previous) => ({ ...previous, [webhook.eventType]: webhook.token }))
        setSavedWebhook(webhook)
      },
    })
  }

  const handleToggleReveal = (eventType: string) => {
    if (revealedTokens[eventType]) {
      forgetToken(eventType)
      return
    }

    setRevealingEventType(eventType)
    revealWebhookTokenMutation.mutate(eventType, {
      onSuccess: (webhook) => setRevealedTokens((previous) => ({ ...previous, [eventType]: webhook.token })),
      onSettled: () => setRevealingEventType(null),
    })
  }

  const handleTest = (eventType: string) => {
    setTestingEventType(eventType)
    testWebhookMutation.mutate(eventType, { onSettled: () => setTestingEventType(null) })
  }

  const handleDelete = (webhook: WebhookConfigurationSummary) => {
    modal.confirm({
      title: "Delete webhook",
      content: `Are you sure you want to delete the "${formatWebhookEventType(webhook.eventType)}" webhook? We will stop calling ${webhook.url}.`,
      okText: "Yes",
      okButtonProps: { danger: true },
      cancelText: "No",
      onOk: () => {
        setDeletingEventType(webhook.eventType)
        deleteWebhookMutation.mutate(webhook.eventType, {
          onSettled: () => setDeletingEventType(null),
          onSuccess: () => forgetToken(webhook.eventType),
        })
      },
    })
  }

  const columns = [
    {
      title: "Event",
      dataIndex: "eventType",
      key: "eventType",
      render: (eventType: string) => formatWebhookEventType(eventType),
    },
    {
      title: "URL",
      dataIndex: "url",
      key: "url",
      render: (url: string) => <span className="webhooks-url">{url}</span>,
    },
    {
      title: "Token",
      dataIndex: "maskedToken",
      key: "maskedToken",
      render: (maskedToken: string, record: WebhookConfigurationSummary) => {
        const revealedToken = revealedTokens[record.eventType]

        return (
          <span className="webhooks-token">
            {revealedToken ? (
              <Copyable value={revealedToken} />
            ) : (
              <span className="webhooks-token-masked">{maskedToken}</span>
            )}
            <Tooltip title={revealedToken ? "Hide token" : "Show token"}>
              <Button
                type="text"
                size="small"
                aria-label={revealedToken ? "Hide token" : "Show token"}
                loading={revealingEventType === record.eventType}
                icon={revealedToken ? <EyeInvisibleOutlined /> : <EyeOutlined />}
                onClick={() => handleToggleReveal(record.eventType)}
              />
            </Tooltip>
          </span>
        )
      },
    },
    {
      title: "Updated",
      dataIndex: "updatedAt",
      key: "updatedAt",
      render: (updatedAt: string) => formatDateTime(updatedAt, "-"),
    },
    {
      title: "",
      key: "actions",
      align: "right" as const,
      render: (_: unknown, record: WebhookConfigurationSummary) => (
        <Space size={4}>
          <Tooltip title="Sends a sample event with Authorization: Bearer <token of this webhook>">
            <Button
              type="text"
              loading={testingEventType === record.eventType}
              icon={<SendOutlined />}
              onClick={() => handleTest(record.eventType)}
            >
              Send test
            </Button>
          </Tooltip>
          <Button
            type="text"
            danger
            aria-label="Delete webhook"
            loading={deletingEventType === record.eventType}
            icon={<DeleteOutlined />}
            onClick={() => handleDelete(record)}
          />
        </Space>
      ),
    },
  ]

  return (
    <>
      <OrganizationTabsCard
        extra={
          <Tooltip title={isEverythingConfigured ? "Webhooks are configured for every event" : undefined}>
            <Button
              icon={<PlusOutlined />}
              disabled={isEverythingConfigured || eventTypes.length === 0}
              onClick={() => setIsAddModalOpen(true)}
            >
              Add webhook
            </Button>
          </Tooltip>
        }
      >
        <Table<WebhookConfigurationSummary>
          dataSource={webhookConfigurations}
          columns={withMobileLabels(columns)}
          rowKey="eventType"
          loading={isLoading || isFetching}
          scroll={{ x: "max-content" }}
          className={`webhooks-table ${MOBILE_CARDS_TABLE_CLASS}`}
          pagination={false}
          locale={{ emptyText: <Empty description="No webhooks yet" /> }}
        />
        <WebhookDeliveries eventTypes={eventTypes} />
      </OrganizationTabsCard>
      <AddWebhookModal
        open={isAddModalOpen}
        availableEventTypes={availableEventTypes}
        isSaving={saveWebhookMutation.isPending}
        onSave={handleSave}
        onCancel={() => setIsAddModalOpen(false)}
      />
      <Modal
        open={!!savedWebhook}
        title="Webhook created"
        onCancel={() => setSavedWebhook(null)}
        onOk={() => setSavedWebhook(null)}
        cancelButtonProps={{ style: { display: "none" } }}
        okText="Done"
      >
        <Paragraph>
          We will call your URL on every "{savedWebhook && formatWebhookEventType(savedWebhook.eventType)}" event and
          send this token in the <Text code>Authorization: Bearer &lt;token&gt;</Text> header. Use it to verify that the
          request comes from us. You can always look it up again here.
        </Paragraph>
        <Copyable value={savedWebhook?.token} />
      </Modal>
    </>
  )
}

export default WebhookConfigurationsPage
