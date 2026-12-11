import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { App as AntApp, Button, Empty, Input, Table } from "antd"
import type { FilterValue, SorterResult, TablePaginationConfig } from "antd/es/table/interface"
import { useCallback, useEffect, useMemo, useState } from "react"

import "./styles.css"
import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { UmsApiService } from "../../services"
import { DEBOUNCE_TYPING_TIMEOUT, DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from "../../types/constants.ts"
import type { User } from "../../types/user.ts"
import { formatDate, formatFullName } from "../../utils/format-value.util.ts"
import { MOBILE_CARDS_TABLE_CLASS, withMobileLabels } from "../../utils/mobile-table.util.ts"
import OrganizationTabsCard from "../OrganizationPage/OrganizationTabsCard.tsx"

const MEMBER_SORTABLE_COLS = ["email"]

const MembersListPage = () => {
  const { modal } = AntApp.useApp()
  const navigate = useNavigate()
  const search = useSearch({ from: "/organization/members/" })
  const { notification } = useNotifications()
  const queryClient = useQueryClient()
  const { user } = useUserPermissions()
  const currentUserUid = user.userUid

  const currentSearchTerm = search.searchTerm || ""
  const currentPage = search.page || DEFAULT_PAGE
  const currentSize = search.size || DEFAULT_PAGE_SIZE
  const sort = search.sort || ""
  const [inputValue, setInputValue] = useState(currentSearchTerm)
  const [deletingUserUid, setDeletingUserUid] = useState<string | null>(null)

  useEffect(() => {
    setInputValue(currentSearchTerm)
  }, [currentSearchTerm])

  useEffect(() => {
    const timer = setTimeout(() => {
      const value = inputValue.trim()
      if (value === currentSearchTerm) return
      const searchParams: Record<string, string | number> = { page: DEFAULT_PAGE, size: currentSize }
      if (value) searchParams.searchTerm = value
      if (sort) searchParams.sort = sort
      navigate({
        to: "/organization/members",
        search: searchParams,
      })
    }, DEBOUNCE_TYPING_TIMEOUT)

    return () => clearTimeout(timer)
  }, [currentSearchTerm, inputValue, navigate, currentSize, sort])

  const {
    data: usersResponse,
    isLoading,
    error,
    isFetching,
  } = useQuery({
    queryKey: ["users", currentSearchTerm, currentPage, currentSize, sort],
    queryFn: () =>
      UmsApiService.getCurrentAccountUsers(currentPage, currentSize, currentSearchTerm || undefined, sort || undefined),
  })
  const users = usersResponse?.items ?? []

  useEffect(() => {
    if (error) {
      notification.error(error as Error, "Failed to load users")
    }
  }, [error, notification])

  const deleteUserMutation = useMutation({
    mutationFn: (uid: string) => UmsApiService.deleteUser(uid),
    onMutate: (uid) => {
      setDeletingUserUid(uid)
    },
    onSuccess: () => {
      notification.success("Member removed successfully")
      queryClient.invalidateQueries({ queryKey: ["users"] })
    },
    onError: (err) => {
      notification.error(err as Error, "Failed to remove member")
    },
    onSettled: () => {
      setDeletingUserUid(null)
    },
  })

  const handleRemoveMember = useCallback(
    (user: User) => {
      modal.confirm({
        title: "Remove member",
        content: `Are you sure you want to remove ${user.email}?`,
        okText: "Yes",
        okButtonProps: { danger: true },
        cancelText: "No",
        onOk: () => deleteUserMutation.mutateAsync(user.uid),
      })
    },
    [modal, deleteUserMutation.mutateAsync],
  )

  const columns = useMemo(
    () => [
      {
        title: "Name",
        key: "name",
        ellipsis: true,
        render: (_: unknown, record: User) => {
          const fullName = formatFullName(record.firstName, record.lastName)
          const isCurrentUser = record.uid === currentUserUid
          if (isCurrentUser) {
            return fullName ? `${fullName} (You)` : "You"
          }
          return fullName || "-"
        },
      },
      {
        title: "Email",
        dataIndex: "email",
        key: "email",
        ellipsis: true,
      },
      {
        title: "Roles",
        dataIndex: "roles",
        key: "roles",
        ellipsis: true,
        render: (value: string[]) => (value?.length ? value.join(", ") : "-"),
      },
      {
        title: "Joined",
        dataIndex: "createdAt",
        key: "createdAt",
        render: (value: string) => formatDate(value),
      },
      {
        title: "",
        key: "actions",
        align: "right" as const,
        render: (_: unknown, record: User) => (
          <Button
            danger
            disabled={record.uid === currentUserUid}
            onClick={(event) => {
              event.stopPropagation()
              handleRemoveMember(record)
            }}
            loading={deletingUserUid === record.uid}
          >
            Remove member
          </Button>
        ),
      },
    ],
    [deletingUserUid, handleRemoveMember, currentUserUid],
  )

  let sortField: string | undefined
  let sortOrder: "ascend" | "descend" | undefined
  if (sort) {
    const [field, order] = sort.split(",")
    sortOrder = order === "desc" ? "descend" : "ascend"
    sortField = field
  }

  const handleTableChange = (
    tablePagination: TablePaginationConfig,
    _filters: Record<string, FilterValue | null>,
    sorter: SorterResult<User> | SorterResult<User>[],
  ) => {
    let page = tablePagination.current || DEFAULT_PAGE
    const size = tablePagination.pageSize || DEFAULT_PAGE_SIZE

    if (size !== currentSize) {
      page = 1
    }

    let field = ""
    let order = ""
    if (!Array.isArray(sorter) && sorter && sorter.field && sorter.order) {
      field = sorter.field as string
      order = sorter.order === "descend" ? "desc" : "asc"
    }
    const newSort = field && order ? `${field},${order}` : undefined

    const searchParams: Record<string, string | number> = { page, size }
    if (currentSearchTerm) searchParams.searchTerm = currentSearchTerm
    if (newSort) searchParams.sort = newSort

    navigate({ to: "/organization/members", search: searchParams })
  }

  return (
    <>
      <OrganizationTabsCard
        extra={
          <Input.Search
            allowClear
            placeholder="First name, Last name, Email"
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            className="members-search"
          />
        }
      >
        <Table<User>
          dataSource={users}
          columns={withMobileLabels(
            columns.map((col) => {
              if (!MEMBER_SORTABLE_COLS.includes(col.key)) {
                return { ...col, sortOrder: undefined }
              }

              return { ...col, sorter: true, sortOrder: col.key === sortField ? sortOrder : undefined }
            }),
          )}
          rowKey="uid"
          loading={isLoading || isFetching}
          scroll={{ x: "max-content" }}
          className={`users-table ${MOBILE_CARDS_TABLE_CLASS}`}
          pagination={{
            current: currentPage,
            pageSize: currentSize,
            total: usersResponse?.totalCount || 0,
            showSizeChanger: true,
          }}
          onChange={handleTableChange}
          onRow={(record) => ({
            onClick: () => navigate({ to: "/organization/members/$uid", params: { uid: record.uid } }),
          })}
          locale={{
            emptyText: <Empty description="No people found" />,
            triggerAsc: "Sort ASC",
            triggerDesc: "Sort DESC",
            cancelSort: "Cancel sort",
          }}
        />
      </OrganizationTabsCard>
    </>
  )
}

export default MembersListPage
