import { DeleteOutlined, PlusOutlined } from "@ant-design/icons"
import { Button, Dropdown, Form, Input, Table } from "antd"

const REQUIRED_SI_ATTRIBUTES = ["email", "preferred_username", "profile", "username"]
const OPTIONAL_SI_ATTRIBUTES = ["given_name", "family_name"]

type MappingRow = { key: string; value: string }

const AttributeMappingsTableEdit = () => {
  const form = Form.useFormInstance()
  const rows = (Form.useWatch("attributeMappingsList", form) ?? []) as MappingRow[]

  const availableOptional = OPTIONAL_SI_ATTRIBUTES.filter((attr) => !rows.some((r) => r.value === attr))

  return (
    <Form.Item label="Attribute Mappings" style={{ marginBottom: 0 }}>
      <Form.List name="attributeMappingsList">
        {(fields, { add, remove }) => (
          <>
            <Table
              dataSource={fields}
              rowKey="key"
              pagination={false}
              size="small"
              columns={[
                {
                  title: "Attribute In Your IdP",
                  render: (_, field) => (
                    <Form.Item name={[field.name, "key"]} rules={[{ required: true, message: "Required" }]} noStyle>
                      <Input placeholder="Enter IdP attribute name" />
                    </Form.Item>
                  ),
                },
                {
                  title: "Attribute In SmileInspector",
                  render: (_, field) => (
                    <Form.Item name={[field.name, "value"]} noStyle>
                      <Input disabled />
                    </Form.Item>
                  ),
                },
                {
                  width: 50,
                  render: (_, field) =>
                    REQUIRED_SI_ATTRIBUTES.includes(rows[field.name]?.value) ? null : (
                      <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(field.name)} />
                    ),
                },
              ]}
            />

            {availableOptional.length > 0 && (
              <Dropdown
                menu={{
                  items: availableOptional.map((attr) => ({
                    key: attr,
                    label: attr,
                    onClick: () => add({ key: "", value: attr }),
                  })),
                }}
              >
                <Button type="dashed" icon={<PlusOutlined />} style={{ marginTop: 8 }}>
                  Add optional mapping
                </Button>
              </Dropdown>
            )}
          </>
        )}
      </Form.List>
    </Form.Item>
  )
}

export default AttributeMappingsTableEdit
