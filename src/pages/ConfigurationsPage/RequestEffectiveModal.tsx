import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { Form, Input, Modal } from "antd"

import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { EffectiveConfigurationsApiService } from "../../services"
import UserUidSelector from "./UserUidSelector.tsx"

interface RequestEffectiveModalProps {
  open: boolean
  onClose: () => void
}

interface RequestEffectiveFormValues {
  appName: string
  configName: string
  maxVersion: string
  userUid?: string
}

const RequestEffectiveModal = ({ open, onClose }: RequestEffectiveModalProps) => {
  const [form] = Form.useForm<RequestEffectiveFormValues>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { notification } = useNotifications()

  const mutation = useMutation({
    mutationFn: async (values: RequestEffectiveFormValues) => {
      const appName = values.appName.trim()
      const configName = values.configName.trim()
      const maxVersion = values.maxVersion.trim()
      const userUid = values.userUid?.trim() || undefined
      const data = await EffectiveConfigurationsApiService.getByName({
        appName,
        configName,
        maxVersion,
        userUid,
      })
      return { data, appName, configName, maxVersion, userUid }
    },
    onSuccess: ({ data, appName, configName, maxVersion, userUid }) => {
      queryClient.setQueryData(
        ["effective-configuration", "by-name", appName, configName, maxVersion, userUid ?? null],
        data,
      )
      queryClient.invalidateQueries({ queryKey: ["effective-configurations"] })
      onClose()
      navigate({
        to: "/configurations/effective/by-name/$appName/$configName",
        params: { appName, configName },
        search: { version: maxVersion, ...(userUid ? { userUid } : {}) },
      })
    },
    onError: (err) => {
      notification.error(err as Error, "Failed to request effective configuration")
    },
  })

  const handleOk = () => {
    form.validateFields().then((values) => mutation.mutate(values))
  }

  const handleCancel = () => {
    if (mutation.isPending) return
    onClose()
  }

  return (
    <>
      <Modal
        title="Request effective configuration"
        open={open}
        onCancel={handleCancel}
        onOk={handleOk}
        okText="Request"
        confirmLoading={mutation.isPending}
        cancelButtonProps={{ disabled: mutation.isPending }}
        maskClosable={!mutation.isPending}
        destroyOnHidden
      >
        <Form<RequestEffectiveFormValues> form={form} layout="vertical" preserve={false}>
          <Form.Item label="App Name" name="appName" rules={[{ required: true, message: "App name is required" }]}>
            <Input placeholder="e.g. viewer" autoFocus />
          </Form.Item>
          <Form.Item
            label="Config Name"
            name="configName"
            rules={[{ required: true, message: "Config name is required" }]}
          >
            <Input placeholder="e.g. ui-settings" />
          </Form.Item>
          <Form.Item
            label="Max Version"
            name="maxVersion"
            rules={[{ required: true, message: "Max version is required" }]}
            extra="Highest version to consider when resolving (e.g. 1.2.0.0)"
          >
            <Input placeholder="e.g. 1.2.0.0" />
          </Form.Item>
          <Form.Item label="User" name="userUid">
            <UserFormSelector />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}

interface FormControlProps {
  value?: string
  onChange?: (value: string | undefined) => void
}

const UserFormSelector = ({ value, onChange }: FormControlProps) => (
  <UserUidSelector value={value} onSelect={(uid) => onChange?.(uid)} onClear={() => onChange?.(undefined)} />
)

export default RequestEffectiveModal
