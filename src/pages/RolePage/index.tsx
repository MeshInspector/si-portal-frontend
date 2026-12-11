import { DeleteOutlined, KeyOutlined } from "@ant-design/icons"
import { useNavigate, useParams } from "@tanstack/react-router"
import { Alert, App as AntApp, Button, Card, Empty, Form, Grid, Spin, Switch, Typography } from "antd"
import { useCallback, useEffect, useState } from "react"

import "./styles.css"
import AssignmentCard, { type AssignmentItem } from "../../components/AssignmentCard"
import { useRole, useRoleManagement } from "../../hooks/use-roles.hook.ts"
import { isRoleEditable, type PermissionDto } from "../../types/role.ts"
import RoleFormFields from "../RolesPage/RoleFormFields.tsx"
import type { RoleFormValues } from "../RolesPage/RoleFormModal.tsx"

const { Title } = Typography

type RoleDetailsFormValues = RoleFormValues & { disabled: boolean }

const toAssignmentItem = (permission: PermissionDto): AssignmentItem => ({
  key: permission.uid,
  label: permission.name,
  description: permission.description,
})

const RolePage = () => {
  const screens = Grid.useBreakpoint()
  const isMobile = screens.md === false
  const { modal } = AntApp.useApp()
  const navigate = useNavigate()
  const { uid } = useParams({ from: "/organization/roles/$uid" })
  const [form] = Form.useForm<RoleDetailsFormValues>()
  const [isDirty, setIsDirty] = useState(false)
  const [pendingPermissionUids, setPendingPermissionUids] = useState<string[]>([])

  const {
    role,
    isLoading,
    assignedPermissions,
    availablePermissions,
    isPermissionsLoading,
    updateRoleMutation,
    permissionMutation,
  } = useRole(uid)
  const { deleteRoleMutation } = useRoleManagement()
  const editable = role ? isRoleEditable(role) : false

  const resetForm = useCallback(() => {
    if (!role) return
    form.setFieldsValue({
      name: role.name,
      description: role.description ?? "",
      autoAssignToUsers: !!role.autoAssignToUsers,
      autoAssignToGroups: !!role.autoAssignToGroups,
      disabled: !!role.disabled,
    })
    setIsDirty(false)
  }, [form, role])

  useEffect(() => {
    if (!isDirty) resetForm()
  }, [isDirty, resetForm])

  const handleFinish = (values: RoleDetailsFormValues) => {
    if (!role) return
    updateRoleMutation.mutate(
      {
        name: values.name.trim(),
        description: values.description?.trim() || null,
        accountUid: role.accountUid,
        disabled: values.disabled,
        autoAssignToUsers: values.autoAssignToUsers,
        autoAssignToGroups: values.autoAssignToGroups,
      },
      { onSuccess: () => setIsDirty(false) },
    )
  }

  const handleDelete = () => {
    if (!role) return
    modal.confirm({
      title: "Delete role",
      content: `Are you sure you want to delete the "${role.name}" role? Users and groups that have it will lose its permissions.`,
      okText: "Yes",
      okButtonProps: { danger: true },
      cancelText: "No",
      onOk: () => deleteRoleMutation.mutateAsync(role.uid).then(() => navigate({ to: "/organization/roles" })),
    })
  }

  const togglePermission = (item: AssignmentItem, assigned: boolean) => {
    setPendingPermissionUids((previous) => [...previous, item.key])
    return permissionMutation
      .mutateAsync({ permissionUid: item.key, assign: !assigned })
      .finally(() => setPendingPermissionUids((previous) => previous.filter((key) => key !== item.key)))
  }

  const handleTogglePermission = (item: AssignmentItem, assigned: boolean) => {
    if (!role?.autoUpgradePermissionList) {
      togglePermission(item, assigned).catch(() => undefined)
      return
    }

    modal.confirm({
      title: "Take over role management",
      content: `"${role.name}" is a default role maintained by the platform, so its permissions are kept up to date automatically. ${assigned ? "Unassigning" : "Assigning"} "${item.label}" will turn this off: the platform will no longer update this role, and keeping its permissions up to date will be up to you.`,
      okText: assigned ? "Unassign" : "Assign",
      cancelText: "Cancel",
      onOk: () => togglePermission(item, assigned).catch(() => undefined),
    })
  }

  if (isLoading) {
    return (
      <div className="role-page-loading">
        <Spin size="large" />
      </div>
    )
  }

  if (!role) {
    return <Empty description="Role not found" />
  }

  const deleteButton = editable && (
    <Button danger icon={<DeleteOutlined />} onClick={handleDelete} loading={deleteRoleMutation.isPending}>
      Delete
    </Button>
  )

  return (
    <>
      <Card
        className="role-page"
        title={
          <Title level={3} className="page-title">
            {role.name}
          </Title>
        }
        extra={!isMobile && deleteButton}
      >
        {!editable && (
          <Alert
            className="role-page-alert"
            type="info"
            showIcon
            title="This role is managed by the platform and cannot be changed."
          />
        )}
        <Form
          form={form}
          layout="vertical"
          className="role-form"
          onFinish={handleFinish}
          onValuesChange={() => setIsDirty(true)}
          disabled={!editable || updateRoleMutation.isPending}
        >
          <RoleFormFields />
          <Form.Item label="Disabled" name="disabled" valuePropName="checked">
            <Switch />
          </Form.Item>
          {editable && (
            <Form.Item className="role-form-actions">
              <Button type="primary" htmlType="submit" disabled={!isDirty} loading={updateRoleMutation.isPending}>
                Update
              </Button>
              <Button onClick={resetForm} disabled={!isDirty}>
                Cancel
              </Button>
              {isMobile && deleteButton}
            </Form.Item>
          )}
        </Form>
      </Card>

      <AssignmentCard
        title="Permissions"
        icon={<KeyOutlined />}
        assignedTitle="Assigned Permissions"
        availableTitle="Available Permissions"
        isLoading={isPermissionsLoading}
        readOnly={!editable}
        assigned={assignedPermissions.map(toAssignmentItem)}
        available={availablePermissions.map(toAssignmentItem)}
        pendingKeys={pendingPermissionUids}
        onToggle={handleTogglePermission}
      />
    </>
  )
}

export default RolePage
