import { DeleteOutlined, PlusOutlined } from "@ant-design/icons"
import { useNavigate } from "@tanstack/react-router"
import { App as AntApp, Button, Empty, Input, Table, Tag } from "antd"
import { useState } from "react"

import "./styles.css"
import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { useGroupManagement, useGroups } from "../../hooks/use-groups.hook.ts"
import type { Group } from "../../types/group.ts"
import { formatValue } from "../../utils/format-value.util.ts"
import { MOBILE_CARDS_TABLE_CLASS, withMobileLabels } from "../../utils/mobile-table.util.ts"
import OrganizationTabsCard from "../OrganizationPage/OrganizationTabsCard.tsx"
import GroupFormModal, { type GroupFormValues } from "./GroupFormModal.tsx"

const GroupsPage = () => {
  const navigate = useNavigate()
  const { modal } = AntApp.useApp()
  const { user } = useUserPermissions()
  const { groups, isLoading } = useGroups()
  const { createGroupMutation, deleteGroupMutation } = useGroupManagement()
  const [searchTerm, setSearchTerm] = useState("")
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [deletingGroupUid, setDeletingGroupUid] = useState<string | null>(null)

  const normalizedSearchTerm = searchTerm.trim().toLowerCase()
  const filteredGroups = normalizedSearchTerm
    ? groups.filter((group) => group.name.toLowerCase().includes(normalizedSearchTerm))
    : groups

  const handleCreate = (values: GroupFormValues) => {
    createGroupMutation.mutate(
      { name: values.name, accountUid: user.accountUid },
      {
        onSuccess: (group) => {
          setIsCreateModalOpen(false)
          navigate({ to: "/organization/groups/$uid", params: { uid: group.uid } })
        },
      },
    )
  }

  const handleDelete = (group: Group) => {
    modal.confirm({
      title: "Delete group",
      content: `Are you sure you want to delete the "${group.name}" group? Its members will lose the roles assigned to it.`,
      okText: "Yes",
      okButtonProps: { danger: true },
      cancelText: "No",
      onOk: () => {
        setDeletingGroupUid(group.uid)
        deleteGroupMutation.mutate(group.uid, { onSettled: () => setDeletingGroupUid(null) })
      },
    })
  }

  const columns = [
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
      ellipsis: true,
      sorter: (a: Group, b: Group) => a.name.localeCompare(b.name),
    },
    {
      title: "Roles",
      dataIndex: "roles",
      key: "roles",
      render: (roles: string[]) => (roles.length === 0 ? "-" : roles.map((role) => <Tag key={role}>{role}</Tag>)),
    },
    {
      title: "Disabled",
      dataIndex: "disabled",
      key: "disabled",
      render: (value: boolean) => formatValue(value),
    },
    {
      title: "",
      key: "actions",
      align: "right" as const,
      render: (_: unknown, record: Group) => (
        <Button
          type="text"
          danger
          aria-label="Delete group"
          loading={deletingGroupUid === record.uid}
          icon={<DeleteOutlined />}
          onClick={(event) => {
            event.stopPropagation()
            handleDelete(record)
          }}
        />
      ),
    },
  ]

  return (
    <>
      <OrganizationTabsCard
        extra={
          <Input.Search
            allowClear
            placeholder="Search groups"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="groups-search"
          />
        }
        action={
          <Button icon={<PlusOutlined />} onClick={() => setIsCreateModalOpen(true)}>
            Add group
          </Button>
        }
      >
        <Table<Group>
          dataSource={filteredGroups}
          columns={withMobileLabels(columns)}
          rowKey="uid"
          loading={isLoading}
          onRow={(record) => ({
            onClick: () => navigate({ to: "/organization/groups/$uid", params: { uid: record.uid } }),
          })}
          scroll={{ x: "max-content" }}
          className={`groups-table ${MOBILE_CARDS_TABLE_CLASS}`}
          locale={{
            emptyText: <Empty description="No groups found" />,
            triggerAsc: "Sort ASC",
            triggerDesc: "Sort DESC",
            cancelSort: "Cancel sort",
          }}
        />
      </OrganizationTabsCard>
      <GroupFormModal
        open={isCreateModalOpen}
        isSaving={createGroupMutation.isPending}
        onSave={handleCreate}
        onCancel={() => setIsCreateModalOpen(false)}
      />
    </>
  )
}

export default GroupsPage
