import { MinusOutlined, PlusOutlined, SafetyCertificateOutlined } from "@ant-design/icons"
import { Avatar, Button, Card, Col, Row, Spin, Typography } from "antd"
import type React from "react"

import type { RoleDto } from "../../types/role.ts"

const { Title, Text } = Typography

interface UserRolesCardProps {
  isLoading: boolean
  assignedRoles: RoleDto[]
  availableRoles: RoleDto[]
  pendingRoleUids: string[]
  onToggleRole: (role: RoleDto, assigned: boolean) => void
}

const UserRolesCard: React.FC<UserRolesCardProps> = ({
  isLoading,
  assignedRoles,
  availableRoles,
  pendingRoleUids,
  onToggleRole,
}) => {
  return (
    <Card
      title={
        <Row justify="start" align="middle">
          <Col flex="none" className="page-title-container">
            <Title level={4} className="page-title">
              User Roles
            </Title>
          </Col>
        </Row>
      }
      className="user-roles-card"
    >
      {isLoading ? (
        <Spin />
      ) : assignedRoles.length === 0 && availableRoles.length === 0 ? (
        <Text type="secondary">No roles found</Text>
      ) : (
        <div className="user-roles-grid">
          <div className="user-roles-column">
            <div className="user-roles-column-title">Assigned Roles</div>
            {assignedRoles.length === 0 ? (
              <Text type="secondary">No assigned roles</Text>
            ) : (
              <div className="user-roles-list">
                {assignedRoles.map((role) => {
                  const isPending = role.uid ? pendingRoleUids.includes(role.uid) : false
                  return (
                    <div key={role.uid} className="user-role-item">
                      <div className="user-role-info">
                        <Avatar className="user-role-avatar" size={28} icon={<SafetyCertificateOutlined />} />
                        <Text className="user-role-name">{role.name}</Text>
                      </div>
                      <Button
                        type="link"
                        className="user-role-action user-role-action-unassign"
                        aria-label={`Unassign ${role.name}`}
                        loading={isPending}
                        onClick={() => onToggleRole(role, true)}
                      >
                        <MinusOutlined className="user-role-action-icon" />
                        <span className="user-role-action-text">Unassign</span>
                      </Button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
          <div className="user-roles-column">
            <div className="user-roles-column-title">Available Roles</div>
            {availableRoles.length === 0 ? (
              <Text type="secondary">No available roles</Text>
            ) : (
              <div className="user-roles-list">
                {availableRoles.map((role) => {
                  const isPending = role.uid ? pendingRoleUids.includes(role.uid) : false
                  return (
                    <div key={role.uid} className="user-role-item">
                      <div className="user-role-info">
                        <Avatar className="user-role-avatar" size={28} icon={<SafetyCertificateOutlined />} />
                        <Text className="user-role-name">{role.name}</Text>
                      </div>
                      <Button
                        type="link"
                        className="user-role-action user-role-action-assign"
                        aria-label={`Assign ${role.name}`}
                        loading={isPending}
                        onClick={() => onToggleRole(role, false)}
                      >
                        <PlusOutlined className="user-role-action-icon" />
                        <span className="user-role-action-text">Assign</span>
                      </Button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  )
}

export default UserRolesCard
