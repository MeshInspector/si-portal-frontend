import { useMutation } from "@tanstack/react-query"
import { Form, Input, Modal } from "antd"

import "./styles.css"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { AuthApiService } from "../../services"

interface ChangePasswordModalProps {
  open: boolean
  onClose: () => void
}

interface ChangePasswordFormValues {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

const ChangePasswordModal = ({ open, onClose }: ChangePasswordModalProps) => {
  const [form] = Form.useForm<ChangePasswordFormValues>()
  const { notification } = useNotifications()

  const changePasswordMutation = useMutation({
    mutationFn: (values: ChangePasswordFormValues) =>
      AuthApiService.changePassword({ oldPassword: values.currentPassword, newPassword: values.newPassword }),
    onSuccess: () => {
      notification.success("Password changed")
      onClose()
    },
    onError: (err) => {
      notification.error(err as Error, "Failed to change password")
    },
  })

  const handleOk = () => {
    form.validateFields().then((values) => changePasswordMutation.mutate(values))
  }

  const handleCancel = () => {
    if (changePasswordMutation.isPending) return
    onClose()
  }

  return (
    <>
      <Modal
        rootClassName="change-password-modal"
        title="Change password"
        open={open}
        onCancel={handleCancel}
        onOk={handleOk}
        okText="Save"
        cancelText="Cancel"
        confirmLoading={changePasswordMutation.isPending}
        cancelButtonProps={{ disabled: changePasswordMutation.isPending }}
        maskClosable={!changePasswordMutation.isPending}
        destroyOnHidden
      >
        <Form<ChangePasswordFormValues> form={form} layout="vertical" preserve={false} className="change-password-form">
          <Form.Item name="currentPassword" rules={[{ required: true, message: "Current password is required" }]}>
            <Input.Password placeholder="Current password" autoFocus autoComplete="current-password" />
          </Form.Item>
          <Form.Item name="newPassword" rules={[{ required: true, message: "New password is required" }]}>
            <Input.Password placeholder="New password" autoComplete="new-password" />
          </Form.Item>
          <Form.Item
            name="confirmPassword"
            dependencies={["newPassword"]}
            rules={[
              { required: true, message: "Please confirm the new password" },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue("newPassword") === value) return Promise.resolve()
                  return Promise.reject(new Error("Passwords do not match"))
                },
              }),
            ]}
          >
            <Input.Password placeholder="Confirm new password" autoComplete="new-password" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}

export default ChangePasswordModal
