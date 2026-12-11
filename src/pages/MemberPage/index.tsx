import { DeleteOutlined } from "@ant-design/icons"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useParams } from "@tanstack/react-router"
import { App as AntApp, Button, Card, Col, Empty, Form, Grid, Input, Row, Spin, Switch, Typography } from "antd"
import { useEffect, useRef, useState } from "react"

import "./styles.css"
import Copyable from "../../components/Copyable"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { UmsApiService } from "../../services"
import type { RoleDto } from "../../types/role.ts"
import type { UpdateUserDto } from "../../types/user.ts"
import UserRolesCard from "./UserRolesCard"

const { Title } = Typography

const MemberPage = () => {
  const screens = Grid.useBreakpoint()
  const isMobile = screens.md === false
  const { modal } = AntApp.useApp()
  const { uid } = useParams({ strict: false }) as { uid: string }
  const queryClient = useQueryClient()
  const { notification } = useNotifications()

  const {
    data: user,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["user", uid],
    queryFn: () => UmsApiService.getUser(uid),
    enabled: !!uid,
  })

  const { data: userRoles, isLoading: isRolesLoading } = useQuery({
    queryKey: ["user-roles", uid],
    queryFn: () => UmsApiService.getUserRoles(uid),
    enabled: !!uid,
  })

  const [form] = Form.useForm<UpdateUserDto>()
  const [isDirty, setIsDirty] = useState(false)
  const [pendingRoleUids, setPendingRoleUids] = useState<string[]>([])
  const initialFormValuesRef = useRef<UpdateUserDto>({
    firstName: "",
    lastName: "",
    disabled: false,
  })

  const hasChanges = () => {
    const current = form.getFieldsValue(["firstName", "lastName", "disabled"]) as UpdateUserDto
    const initialFormValues = initialFormValuesRef.current
    return (
      current.firstName.trim() !== initialFormValues.firstName ||
      current.lastName.trim() !== initialFormValues.lastName ||
      current.disabled !== initialFormValues.disabled
    )
  }

  useEffect(() => {
    if (user) {
      initialFormValuesRef.current = {
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        disabled: user.disabled,
      }
      form.setFieldsValue({
        firstName: initialFormValuesRef.current.firstName,
        lastName: initialFormValuesRef.current.lastName,
        disabled: initialFormValuesRef.current.disabled,
      })
      setIsDirty(false)
    }
  }, [form, user])

  useEffect(() => {
    if (error) {
      notification.error(error as Error, "Failed to load user")
    }
  }, [error, notification])

  const updateUserMutation = useMutation({
    mutationFn: (payload: UpdateUserDto) => UmsApiService.updateUser(uid, payload),
    onSuccess: () => {
      notification.success("User updated successfully")
      queryClient.invalidateQueries({ queryKey: ["user", uid] })
      queryClient.invalidateQueries({ queryKey: ["users"] })
    },
    onError: (err) => {
      notification.error(err as Error, "Failed to update user")
    },
  })

  const deleteUserMutation = useMutation({
    mutationFn: () => UmsApiService.deleteUser(uid),
    onSuccess: () => {
      notification.success("User deleted successfully")
      window.location.href = "/organization/members"
    },
    onError: (err) => {
      notification.error(err as Error, "Failed to delete user")
    },
  })

  const roleMutation = useMutation({
    mutationFn: ({ roleUid, assign }: { roleUid: string; assign: boolean }) =>
      assign ? UmsApiService.assignRole(uid, roleUid) : UmsApiService.unassignRole(uid, roleUid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user", uid] })
      queryClient.invalidateQueries({ queryKey: ["user-roles", uid] })
    },
    onError: (err) => {
      notification.error(err as Error, "Failed to update role assignment")
    },
  })

  const assignedRoles = userRoles?.assignedRoles ?? []
  const availableRoles = userRoles?.availableRoles ?? []

  const handleCancel = () => {
    form.setFields([
      { name: "firstName", errors: [] },
      { name: "lastName", errors: [] },
    ])
    form.setFieldsValue({
      firstName: initialFormValuesRef.current.firstName,
      lastName: initialFormValuesRef.current.lastName,
      disabled: initialFormValuesRef.current.disabled,
    })
    setIsDirty(false)
  }

  const handleDelete = () => {
    modal.confirm({
      title: "Delete user",
      content: "Are you sure you want to delete this user?",
      okText: "Yes",
      okButtonProps: { danger: true },
      cancelText: "No",
      onOk: () => deleteUserMutation.mutateAsync(),
    })
  }

  const handleToggleRole = (role: RoleDto, assigned: boolean) => {
    const roleUid = role.uid
    if (!roleUid) return
    setPendingRoleUids((prev) => [...prev, roleUid])
    roleMutation.mutate(
      { roleUid, assign: !assigned },
      {
        onSettled: () => {
          setPendingRoleUids((prev) => prev.filter((id) => id !== roleUid))
        },
      },
    )
  }

  const handleFinish = (values: UpdateUserDto) => {
    updateUserMutation.mutate({
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      disabled: values.disabled,
    })
  }

  const deleteButton = (
    <Button
      danger
      icon={<DeleteOutlined />}
      onClick={handleDelete}
      loading={deleteUserMutation.isPending}
      className="user-delete-button"
    >
      Delete
    </Button>
  )

  return (
    <>
      {isLoading ? (
        <div className="member-page-loading">
          <Spin size="large" />
        </div>
      ) : !user ? (
        <Empty description="User not found" />
      ) : (
        <>
          <Card
            className="member-page"
            title={
              <Row justify="start" align="middle">
                <Col flex="auto" className="page-title-container">
                  <Title level={3} className="page-title">
                    <Copyable value={user.email}>{user.email}</Copyable>
                  </Title>
                </Col>
              </Row>
            }
            extra={!isMobile && deleteButton}
          >
            <Form
              form={form}
              layout="vertical"
              className="user-update-form"
              onFinish={handleFinish}
              onValuesChange={() => setIsDirty(hasChanges())}
            >
              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    label="First Name"
                    name="firstName"
                    normalize={(value: string) => value?.trimStart()}
                    rules={[
                      { required: true, message: "First Name is required" },
                      { whitespace: true, message: "First Name cannot be blank" },
                    ]}
                  >
                    <Input />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item
                    label="Last Name"
                    name="lastName"
                    normalize={(value: string) => value?.trimStart()}
                    rules={[
                      { required: true, message: "Last Name is required" },
                      { whitespace: true, message: "Last Name cannot be blank" },
                    ]}
                  >
                    <Input />
                  </Form.Item>
                </Col>
              </Row>
              <Form.Item label="Disabled" name="disabled" valuePropName="checked">
                <Switch />
              </Form.Item>
              <Form.Item className="user-form-actions">
                <Button type="primary" htmlType="submit" disabled={!isDirty} loading={updateUserMutation.isPending}>
                  Update
                </Button>
                <Button onClick={handleCancel} disabled={!isDirty}>
                  Cancel
                </Button>
                {isMobile && deleteButton}
              </Form.Item>
            </Form>
          </Card>

          <UserRolesCard
            isLoading={isRolesLoading}
            assignedRoles={assignedRoles}
            availableRoles={availableRoles}
            pendingRoleUids={pendingRoleUids}
            onToggleRole={handleToggleRole}
          />
        </>
      )}
    </>
  )
}

export default MemberPage
