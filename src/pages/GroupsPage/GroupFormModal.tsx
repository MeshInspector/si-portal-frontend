import { Form, Input, Modal } from "antd"

export interface GroupFormValues {
  name: string
}

interface GroupFormModalProps {
  open: boolean
  isSaving: boolean
  onSave: (values: GroupFormValues) => void
  onCancel: () => void
}

const GroupFormModal = ({ open, isSaving, onSave, onCancel }: GroupFormModalProps) => {
  const [form] = Form.useForm<GroupFormValues>()

  return (
    <Modal
      open={open}
      title="Add group"
      okText="Create"
      onOk={() => form.submit()}
      onCancel={onCancel}
      confirmLoading={isSaving}
      afterClose={() => form.resetFields()}
      destroyOnHidden
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={(values) => onSave({ name: values.name.trim() })}
        disabled={isSaving}
      >
        <Form.Item
          label="Name"
          name="name"
          normalize={(value: string) => value?.trimStart()}
          rules={[
            { required: true, message: "Name is required" },
            { whitespace: true, message: "Name cannot be blank" },
          ]}
        >
          <Input autoComplete="off" />
        </Form.Item>
      </Form>
    </Modal>
  )
}

export default GroupFormModal
