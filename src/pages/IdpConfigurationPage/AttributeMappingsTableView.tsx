import { Table } from "antd"

const AttributeMappingsTableView = ({ mappings }: { mappings: Record<string, string> }) => {
  const dataSource = Object.entries(mappings).map(([key, value]) => ({
    key,
    idpAttribute: value,
    cognitoAttribute: key,
  }))

  return (
    <Table
      className="idp-mappings-table"
      dataSource={dataSource}
      columns={[
        { title: "Attribute In Your IdP", dataIndex: "idpAttribute", key: "idpAttribute" },
        { title: "Attribute In SmileInspector", dataIndex: "cognitoAttribute", key: "cognitoAttribute" },
      ]}
      pagination={false}
      size="small"
    />
  )
}

export default AttributeMappingsTableView
