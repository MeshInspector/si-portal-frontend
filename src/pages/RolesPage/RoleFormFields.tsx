import { Form, Input, Switch } from "antd"

const RoleFormFields = () => (
  <>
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
    <Form.Item label="Description" name="description">
      <Input.TextArea autoSize={{ minRows: 2, maxRows: 6 }} />
    </Form.Item>
    <Form.Item
      label="Auto assign on new users"
      name="autoAssignToUsers"
      valuePropName="checked"
      tooltip="Every user added to the organization gets this role"
    >
      <Switch />
    </Form.Item>
    <Form.Item
      label="Auto assign on new groups"
      name="autoAssignToGroups"
      valuePropName="checked"
      tooltip="Every group created in the organization gets this role"
    >
      <Switch />
    </Form.Item>
  </>
)

export default RoleFormFields
