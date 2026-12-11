import { DeleteOutlined, SafetyCertificateOutlined, UserOutlined } from "@ant-design/icons"
import { useNavigate, useParams } from "@tanstack/react-router"
import { App as AntApp, Button, Card, Empty, Form, Grid, Input, Spin, Switch, Typography } from "antd"
import { useCallback, useEffect, useState } from "react"

import "./styles.css"
import AssignmentCard, { type AssignmentItem } from "../../components/AssignmentCard"
import { useGroup, useGroupManagement } from "../../hooks/use-groups.hook.ts"
import type { RoleDto } from "../../types/role.ts"
import type { User } from "../../types/user.ts"

const { Title } = Typography

interface GroupDetailsFormValues {
  name: string
  disabled: boolean
}

const userToAssignmentItem = (user: User): AssignmentItem => {
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ")
  return { key: user.uid, label: fullName || user.email, description: fullName ? user.email : null }
}

const roleToAssignmentItem = (role: RoleDto): AssignmentItem => ({
  key: role.uid,
  label: role.name,
  description: role.description,
})

const usePendingKeys = () => {
  const [pendingKeys, setPendingKeys] = useState<string[]>([])
  const track = (key: string) => {
    setPendingKeys((previous) => [...previous, key])
    return () => setPendingKeys((previous) => previous.filter((pendingKey) => pendingKey !== key))
  }
  return { pendingKeys, track }
}

const GroupPage = () => {
  const screens = Grid.useBreakpoint()
  const isMobile = screens.md === false
  const { modal } = AntApp.useApp()
  const navigate = useNavigate()
  const { uid } = useParams({ from: "/organization/groups/$uid" })
  const [form] = Form.useForm<GroupDetailsFormValues>()
  const [isDirty, setIsDirty] = useState(false)
  const members = usePendingKeys()
  const roles = usePendingKeys()

  const {
    group,
    isLoading,
    assignedUsers,
    availableUsers,
    isUsersLoading,
    assignedRoles,
    availableRoles,
    isRolesLoading,
    updateGroupMutation,
    memberMutation,
    roleMutation,
  } = useGroup(uid)
  const { deleteGroupMutation } = useGroupManagement()

  const resetForm = useCallback(() => {
    if (!group) return
    form.setFieldsValue({ name: group.name, disabled: group.disabled })
    setIsDirty(false)
  }, [form, group])

  useEffect(() => resetForm(), [resetForm])

  const handleFinish = (values: GroupDetailsFormValues) => {
    if (!group) return
    updateGroupMutation.mutate(
      { name: values.name.trim(), accountUid: group.accountUid, disabled: values.disabled },
      { onSuccess: () => setIsDirty(false) },
    )
  }

  const handleDelete = () => {
    if (!group) return
    modal.confirm({
      title: "Delete group",
      content: `Are you sure you want to delete the "${group.name}" group? Its members will lose the roles assigned to it.`,
      okText: "Yes",
      okButtonProps: { danger: true },
      cancelText: "No",
      onOk: () => deleteGroupMutation.mutateAsync(group.uid).then(() => navigate({ to: "/organization/groups" })),
    })
  }

  const handleToggleMember = (item: AssignmentItem, assigned: boolean) => {
    memberMutation.mutate({ userUid: item.key, assign: !assigned }, { onSettled: members.track(item.key) })
  }

  const handleToggleRole = (item: AssignmentItem, assigned: boolean) => {
    roleMutation.mutate({ roleUid: item.key, assign: !assigned }, { onSettled: roles.track(item.key) })
  }

  if (isLoading) {
    return (
      <div className="group-page-loading">
        <Spin size="large" />
      </div>
    )
  }

  if (!group) {
    return <Empty description="Group not found" />
  }

  const deleteButton = (
    <Button danger icon={<DeleteOutlined />} onClick={handleDelete} loading={deleteGroupMutation.isPending}>
      Delete
    </Button>
  )

  return (
    <>
      <Card
        className="group-page"
        title={
          <Title level={3} className="page-title">
            {group.name}
          </Title>
        }
        extra={!isMobile && deleteButton}
      >
        <Form
          form={form}
          layout="vertical"
          className="group-form"
          onFinish={handleFinish}
          onValuesChange={() => setIsDirty(true)}
          disabled={updateGroupMutation.isPending}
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
          <Form.Item label="Disabled" name="disabled" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item className="group-form-actions">
            <Button type="primary" htmlType="submit" disabled={!isDirty} loading={updateGroupMutation.isPending}>
              Update
            </Button>
            <Button onClick={resetForm} disabled={!isDirty}>
              Cancel
            </Button>
            {isMobile && deleteButton}
          </Form.Item>
        </Form>
      </Card>

      <AssignmentCard
        title="Members"
        icon={<UserOutlined />}
        assignedTitle="Group Members"
        availableTitle="Other Members"
        isLoading={isUsersLoading}
        assigned={assignedUsers.map(userToAssignmentItem)}
        available={availableUsers.map(userToAssignmentItem)}
        pendingKeys={members.pendingKeys}
        onToggle={handleToggleMember}
      />

      <AssignmentCard
        title="Roles"
        icon={<SafetyCertificateOutlined />}
        assignedTitle="Assigned Roles"
        availableTitle="Available Roles"
        isLoading={isRolesLoading}
        assigned={assignedRoles.map(roleToAssignmentItem)}
        available={availableRoles.map(roleToAssignmentItem)}
        pendingKeys={roles.pendingKeys}
        onToggle={handleToggleRole}
      />
    </>
  )
}

export default GroupPage
