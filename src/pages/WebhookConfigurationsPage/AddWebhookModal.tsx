import { Form, Input, Modal, Select } from "antd"

import { formatWebhookEventType, isHttpsUrl, MAX_WEBHOOK_URL_LENGTH } from "../../types/webhook-configuration.ts"
import WebhookRequestPreview from "./WebhookRequestPreview.tsx"

export interface AddWebhookFormValues {
  eventType: string
  url: string
}

interface AddWebhookModalProps {
  open: boolean
  availableEventTypes: string[]
  isSaving: boolean
  onSave: (values: AddWebhookFormValues) => void
  onCancel: () => void
}

const AddWebhookModal = ({ open, availableEventTypes, isSaving, onSave, onCancel }: AddWebhookModalProps) => {
  const [form] = Form.useForm<AddWebhookFormValues>()
  const eventType = Form.useWatch("eventType", form)
  const url = Form.useWatch("url", form)

  const handleFinish = (values: AddWebhookFormValues) => {
    onSave({ eventType: values.eventType, url: values.url.trim() })
  }

  return (
    <Modal
      open={open}
      title="Add webhook"
      width={640}
      okText="Save"
      onOk={() => form.submit()}
      onCancel={onCancel}
      confirmLoading={isSaving}
      afterClose={() => form.resetFields()}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" onFinish={handleFinish} disabled={isSaving}>
        <Form.Item label="Event" name="eventType" rules={[{ required: true, message: "Select an event" }]}>
          <Select
            placeholder="Select an event"
            options={availableEventTypes.map((eventType) => ({
              value: eventType,
              label: formatWebhookEventType(eventType),
            }))}
          />
        </Form.Item>
        <Form.Item
          label="URL"
          name="url"
          validateFirst
          rules={[
            { required: true, whitespace: true, message: "URL is required" },
            { max: MAX_WEBHOOK_URL_LENGTH, message: `URL must be at most ${MAX_WEBHOOK_URL_LENGTH} characters` },
            {
              validator: (_, value: string | undefined) =>
                !value || isHttpsUrl(value)
                  ? Promise.resolve()
                  : Promise.reject(new Error("Enter a valid URL starting with https://")),
            },
          ]}
        >
          <Input placeholder="https://example.com/webhooks" autoComplete="off" />
        </Form.Item>
        {eventType && <WebhookRequestPreview eventType={eventType} url={url} />}
      </Form>
    </Modal>
  )
}

export default AddWebhookModal
