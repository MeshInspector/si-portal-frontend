import { DeleteOutlined } from "@ant-design/icons"
import { Button, Popconfirm, Space } from "antd"
import type React from "react"

interface CaseActionsProps {
  caseCode: string
  onDelete: () => void
}

const CaseActions: React.FC<CaseActionsProps> = ({ caseCode, onDelete }) => {
  return (
    <Space>
      <Popconfirm
        title="Delete Case"
        description={`Are you sure you want to delete case ${caseCode}?`}
        onConfirm={onDelete}
        okText="Yes"
        cancelText="No"
        okButtonProps={{ danger: true }}
      >
        <Button type="default" icon={<DeleteOutlined />} danger>
          Delete Case
        </Button>
      </Popconfirm>
    </Space>
  )
}

export default CaseActions
