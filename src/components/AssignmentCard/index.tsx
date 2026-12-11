import { MinusOutlined, PlusOutlined } from "@ant-design/icons"
import { Avatar, Button, Card, Spin, Typography } from "antd"
import type React from "react"

import "./styles.css"

const { Title, Text } = Typography

export interface AssignmentItem {
  key: string
  label: string
  description?: string | null
}

interface AssignmentCardProps {
  title: string
  icon: React.ReactNode
  assignedTitle: string
  availableTitle: string
  isLoading: boolean
  readOnly?: boolean
  assigned: AssignmentItem[]
  available: AssignmentItem[]
  pendingKeys: string[]
  onToggle: (item: AssignmentItem, assigned: boolean) => void
}

type AssignmentColumnProps = {
  title: string
  emptyText: string
  items: AssignmentItem[]
  assigned: boolean
} & Pick<AssignmentCardProps, "icon" | "readOnly" | "pendingKeys" | "onToggle">

const AssignmentColumn = ({
  title,
  emptyText,
  items,
  assigned,
  icon,
  readOnly,
  pendingKeys,
  onToggle,
}: AssignmentColumnProps) => (
  <div className="assignment-column">
    <div className="assignment-column-title">{title}</div>
    {items.length === 0 ? (
      <Text type="secondary">{emptyText}</Text>
    ) : (
      <div className="assignment-list">
        {items.map((item) => (
          <div key={item.key} className="assignment-item">
            <div className="assignment-info">
              <Avatar className="assignment-avatar" size={28} icon={icon} />
              <div className="assignment-text">
                <Text className="assignment-name">{item.label}</Text>
                {item.description && (
                  <Text type="secondary" className="assignment-description">
                    {item.description}
                  </Text>
                )}
              </div>
            </div>
            {!readOnly && (
              <Button
                type="link"
                className="assignment-action"
                aria-label={`${assigned ? "Unassign" : "Assign"} ${item.label}`}
                loading={pendingKeys.includes(item.key)}
                onClick={() => onToggle(item, assigned)}
              >
                {assigned ? (
                  <MinusOutlined className="assignment-action-icon" />
                ) : (
                  <PlusOutlined className="assignment-action-icon" />
                )}
                <span className="assignment-action-text">{assigned ? "Unassign" : "Assign"}</span>
              </Button>
            )}
          </div>
        ))}
      </div>
    )}
  </div>
)

const AssignmentCard: React.FC<AssignmentCardProps> = ({
  title,
  icon,
  assignedTitle,
  availableTitle,
  isLoading,
  readOnly,
  assigned,
  available,
  pendingKeys,
  onToggle,
}) => (
  <Card
    title={
      <Title level={4} className="page-title">
        {title}
      </Title>
    }
    className="assignment-card"
  >
    {isLoading ? (
      <Spin />
    ) : (
      <div className={readOnly ? "assignment-grid assignment-grid-single" : "assignment-grid"}>
        <AssignmentColumn
          title={assignedTitle}
          emptyText="Nothing assigned"
          items={assigned}
          assigned
          icon={icon}
          readOnly={readOnly}
          pendingKeys={pendingKeys}
          onToggle={onToggle}
        />
        {!readOnly && (
          <AssignmentColumn
            title={availableTitle}
            emptyText="Nothing available"
            items={available}
            assigned={false}
            icon={icon}
            pendingKeys={pendingKeys}
            onToggle={onToggle}
          />
        )}
      </div>
    )}
  </Card>
)

export default AssignmentCard
