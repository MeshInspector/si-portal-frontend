import { Form, Modal } from "antd"

import RoleFormFields from "./RoleFormFields.tsx"

export interface RoleFormValues {
  name: string
  description?: string | null
  autoAssignToUsers: boolean
  autoAssignToGroups: boolean
}

interface RoleFormModalProps {
  open: boolean
  isSaving: boolean
  onSave: (values: RoleFormValues) => void
  onCancel: () => void
}

const INITIAL_VALUES: RoleFormValues = {
  name: "",
  description: "",
  autoAssignToUsers: false,
  autoAssignToGroups: false,
}

const RoleFormModal = ({ open, isSaving, onSave, onCancel }: RoleFormModalProps) => {
  const [form] = Form.useForm<RoleFormValues>()

  const handleFinish = (values: RoleFormValues) => {
    onSave({ ...values, name: values.name.trim(), description: values.description?.trim() || null })
  }

  return (
    <Modal
      open={open}
      title="Add role"
      okText="Create"
      onOk={() => form.submit()}
      onCancel={onCancel}
      confirmLoading={isSaving}
      afterClose={() => form.resetFields()}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" initialValues={INITIAL_VALUES} onFinish={handleFinish} disabled={isSaving}>
        <RoleFormFields />
      </Form>
    </Modal>
  )
}

export default RoleFormModal
