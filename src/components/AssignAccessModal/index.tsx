import { useQuery } from "@tanstack/react-query"
import { Button, Empty, Input, Modal, Table, Tabs } from "antd"
import { useEffect, useMemo, useState } from "react"

import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { UmsApiService } from "../../services"
import { PERMISSION_CODES } from "../../types/auth.ts"
import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from "../../types/constants.ts"
import type { AssignableGroup } from "../../types/group.ts"
import type { User, UsersPaginatedResponse } from "../../types/user.ts"
import { formatFullName } from "../../utils/format-value.util.ts"

interface AssignAccessModalProps {
  open: boolean
  onCancel: () => void
  onAssignUser: (userUid: string) => void
  onAssignGroup: (groupUid: string) => void
  isLoading?: boolean
  excludeUserUids?: string[]
  excludeGroupUids?: string[]
  accountUid?: string | null
}

const AssignAccessModal = ({
  open,
  onCancel,
  onAssignUser,
  onAssignGroup,
  isLoading = false,
  excludeUserUids = [],
  excludeGroupUids = [],
  accountUid,
}: AssignAccessModalProps) => {
  const { hasPermission } = useUserPermissions()
  const [page, setPage] = useState(DEFAULT_PAGE)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [inputValue, setInputValue] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [groupSearch, setGroupSearch] = useState("")

  const targetAccountUid = hasPermission(PERMISSION_CODES.ROOT_ADMIN) ? (accountUid ?? null) : null

  const {
    data,
    isLoading: isLoadingUsers,
    isFetching,
  } = useQuery<UsersPaginatedResponse>({
    queryKey: [
      "assignable-users",
      targetAccountUid ?? "current",
      PERMISSION_CODES.VIEW_ALL_ACCOUNT_CASES,
      page,
      pageSize,
      searchTerm,
    ],
    queryFn: () =>
      UmsApiService.getAccountUsersByPermission({
        accountUid: targetAccountUid,
        page,
        size: pageSize,
        searchTerm: searchTerm || undefined,
        excludePermission: PERMISSION_CODES.VIEW_ALL_ACCOUNT_CASES,
      }),
    enabled: open,
  })

  const { data: allGroups = [], isLoading: isLoadingGroups } = useQuery<AssignableGroup[]>({
    queryKey: ["assignable-groups", targetAccountUid ?? "current"],
    queryFn: () => UmsApiService.getAssignableGroups(targetAccountUid),
    enabled: open,
  })

  useEffect(() => {
    if (!open) {
      setPage(DEFAULT_PAGE)
      setPageSize(DEFAULT_PAGE_SIZE)
      setInputValue("")
      setSearchTerm("")
      setGroupSearch("")
    }
  }, [open])

  const users = (data?.items ?? []).filter((user) => !excludeUserUids.includes(user.uid))

  const groups = useMemo(() => {
    const term = groupSearch.trim().toLowerCase()
    return allGroups
      .filter((group) => !group.disabled && !excludeGroupUids.includes(group.uid))
      .filter((group) => !term || group.name.toLowerCase().includes(term))
  }, [allGroups, excludeGroupUids, groupSearch])

  const handleSearch = (value: string) => {
    setPage(DEFAULT_PAGE)
    setSearchTerm(value.trim())
  }

  const userColumns = [
    {
      title: "User Name",
      key: "name",
      ellipsis: true,
      render: (_: unknown, record: User) => formatFullName(record.firstName, record.lastName) || record.username || "-",
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
      ellipsis: true,
    },
    {
      title: "",
      key: "action",
      align: "right" as const,
      width: 110,
      render: (_: unknown, record: User) => (
        <Button type="primary" size="small" disabled={isLoading} onClick={() => onAssignUser(record.uid)}>
          Choose
        </Button>
      ),
    },
  ]

  const groupColumns = [
    {
      title: "Group Name",
      dataIndex: "name",
      key: "name",
      ellipsis: true,
    },
    {
      title: "",
      key: "action",
      align: "right" as const,
      width: 110,
      render: (_: unknown, record: AssignableGroup) => (
        <Button type="primary" size="small" disabled={isLoading} onClick={() => onAssignGroup(record.uid)}>
          Choose
        </Button>
      ),
    },
  ]

  return (
    <Modal title="Assign Access" open={open} onCancel={onCancel} footer={null} width={640}>
      <Tabs
        defaultActiveKey="users"
        items={[
          {
            key: "users",
            label: "Users",
            children: (
              <>
                <Input.Search
                  allowClear
                  placeholder="First name, Last name, Email"
                  value={inputValue}
                  onChange={(event) => setInputValue(event.target.value)}
                  onSearch={handleSearch}
                  style={{ marginBottom: 12 }}
                />
                <Table<User>
                  rowKey="uid"
                  size="small"
                  columns={userColumns}
                  dataSource={users}
                  loading={isLoadingUsers || isFetching}
                  pagination={{
                    current: page,
                    pageSize,
                    total: data?.totalCount ?? 0,
                    showSizeChanger: true,
                    onChange: (nextPage, nextPageSize) => {
                      setPage(nextPageSize !== pageSize ? DEFAULT_PAGE : nextPage)
                      setPageSize(nextPageSize)
                    },
                  }}
                  locale={{ emptyText: <Empty description="No doctors found" /> }}
                />
              </>
            ),
          },
          {
            key: "groups",
            label: "Groups",
            children: (
              <>
                <Input.Search
                  allowClear
                  placeholder="Group name"
                  value={groupSearch}
                  onChange={(event) => setGroupSearch(event.target.value)}
                  style={{ marginBottom: 12 }}
                />
                <Table<AssignableGroup>
                  rowKey="uid"
                  size="small"
                  columns={groupColumns}
                  dataSource={groups}
                  loading={isLoadingGroups}
                  pagination={{ pageSize: DEFAULT_PAGE_SIZE, hideOnSinglePage: true }}
                  locale={{ emptyText: <Empty description="No groups found" /> }}
                />
              </>
            ),
          },
        ]}
      />
    </Modal>
  )
}

export default AssignAccessModal
