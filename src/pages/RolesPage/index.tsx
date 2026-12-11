import { DeleteOutlined, LockOutlined, PlusOutlined } from "@ant-design/icons"
import { useQuery } from "@tanstack/react-query"
import { useRouter, useSearch } from "@tanstack/react-router"
import { App as AntApp, Button, Empty, Input, Table, Tag, Tooltip } from "antd"
import type { FilterValue, SorterResult, TablePaginationConfig } from "antd/es/table/interface"
import { useEffect, useState } from "react"

import "./styles.css"
import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { useRoleManagement } from "../../hooks/use-roles.hook.ts"
import { UmsApiService } from "../../services"
import { DEBOUNCE_TYPING_TIMEOUT, DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from "../../types/constants.ts"
import { isRoleEditable, type RoleExtendedDto, type RolePaginatedResponse } from "../../types/role.ts"
import { formatValue } from "../../utils/format-value.util.ts"
import { MOBILE_CARDS_TABLE_CLASS, withMobileLabels } from "../../utils/mobile-table.util.ts"
import OrganizationTabsCard from "../OrganizationPage/OrganizationTabsCard.tsx"
import { getAutoAssignWarning } from "./auto-assign-warning.ts"
import RoleFormModal, { type RoleFormValues } from "./RoleFormModal.tsx"

const RolesPage = () => {
  const router = useRouter()
  const { modal } = AntApp.useApp()
  const { user } = useUserPermissions()
  const { createRoleMutation, deleteRoleMutation } = useRoleManagement()
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [deletingRoleUid, setDeletingRoleUid] = useState<string | null>(null)
  const search = useSearch({ from: "/organization/roles/" })
  const currentSearchTerm = search.searchTerm || ""
  const currentPage = search.page || DEFAULT_PAGE
  const currentSize = search.size || DEFAULT_PAGE_SIZE
  const sort = search.sort || ""
  const [inputValue, setInputValue] = useState(currentSearchTerm)

  useEffect(() => {
    setInputValue(currentSearchTerm)
  }, [currentSearchTerm])

  useEffect(() => {
    const timer = setTimeout(() => {
      const value = inputValue.trim()
      if (value === currentSearchTerm) return
      router.navigate({
        to: "/organization/roles",
        search: value
          ? { searchTerm: value, page: DEFAULT_PAGE, size: currentSize }
          : { page: DEFAULT_PAGE, size: currentSize },
      })
    }, DEBOUNCE_TYPING_TIMEOUT)

    return () => clearTimeout(timer)
  }, [currentSearchTerm, currentSize, inputValue, router])

  const {
    data: rolesResponse,
    isLoading: isRolesLoading,
    isFetching: isRolesFetching,
  } = useQuery<RolePaginatedResponse>({
    queryKey: ["roles", currentSearchTerm, currentPage, currentSize, sort],
    queryFn: () =>
      UmsApiService.getRoles({
        page: currentPage - 1,
        size: currentSize,
        searchTerm: currentSearchTerm || undefined,
        sort: sort || undefined,
      }),
  })
  const roles = rolesResponse?.items ?? []

  const handleCreate = (values: RoleFormValues) => {
    const create = () =>
      createRoleMutation.mutateAsync({ ...values, accountUid: user.accountUid }).then((role) => {
        setIsCreateModalOpen(false)
        router.navigate({ to: "/organization/roles/$uid", params: { uid: role.uid } })
      })
    const autoAssignWarning = getAutoAssignWarning(values.autoAssignToUsers, values.autoAssignToGroups)

    if (!autoAssignWarning) {
      create().catch(() => undefined)
      return
    }

    modal.confirm({
      title: "Enable auto assign",
      content: autoAssignWarning,
      okText: "Create",
      cancelText: "Cancel",
      onOk: () => create().catch(() => undefined),
    })
  }

  const handleDelete = (role: RoleExtendedDto) => {
    modal.confirm({
      title: "Delete role",
      content: `Are you sure you want to delete the "${role.name}" role? Users and groups that have it will lose its permissions.`,
      okText: "Yes",
      okButtonProps: { danger: true },
      cancelText: "No",
      onOk: () => {
        setDeletingRoleUid(role.uid)
        deleteRoleMutation.mutate(role.uid, { onSettled: () => setDeletingRoleUid(null) })
      },
    })
  }

  const ROLE_SORTABLE_COLS = ["name", "disabled"]
  const roleColumns = [
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
      ellipsis: true,
      render: (name: string, record: RoleExtendedDto) =>
        isRoleEditable(record) ? (
          name
        ) : (
          <span className="roles-name">
            {name}
            <Tooltip title="This role is managed by the platform and cannot be changed">
              <Tag icon={<LockOutlined />} className="roles-managed-tag">
                Managed
              </Tag>
            </Tooltip>
          </span>
        ),
    },
    {
      title: "Permissions",
      dataIndex: "permissions",
      key: "permissions",
      render: (permissions: string[]) => permissions.length,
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
      render: (_: unknown, record: RoleExtendedDto) =>
        isRoleEditable(record) && (
          <Button
            type="text"
            danger
            aria-label="Delete role"
            loading={deletingRoleUid === record.uid}
            icon={<DeleteOutlined />}
            onClick={(event) => {
              event.stopPropagation()
              handleDelete(record)
            }}
          />
        ),
    },
  ]

  let sortField: string | undefined
  let sortOrder: "ascend" | "descend" | undefined
  if (sort) {
    const [field, order] = sort.split(",")
    sortOrder = order === "desc" ? "descend" : "ascend"
    sortField = field
  }

  const handleTableChange = (
    pagination: TablePaginationConfig,
    _filters: Record<string, FilterValue | null>,
    sorter: SorterResult<RoleExtendedDto> | SorterResult<RoleExtendedDto>[],
  ) => {
    let nextPage = pagination.current || DEFAULT_PAGE
    const nextSize = pagination.pageSize || currentSize

    if (nextSize !== currentSize) {
      nextPage = 1
    }

    let field = ""
    let order = ""
    if (!Array.isArray(sorter) && sorter && sorter.field && sorter.order) {
      field = sorter.field as string
      order = sorter.order === "descend" ? "desc" : "asc"
    }
    const newSort = field && order ? `${field},${order}` : undefined

    const searchParams: Record<string, string | number> = { page: nextPage, size: nextSize }
    if (currentSearchTerm) searchParams.searchTerm = currentSearchTerm
    if (newSort) searchParams.sort = newSort

    router.navigate({
      to: "/organization/roles",
      search: searchParams,
    })
  }

  return (
    <>
      <OrganizationTabsCard
        extra={
          <Input.Search
            allowClear
            placeholder="Search roles"
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            className="roles-search"
          />
        }
        action={
          <Button icon={<PlusOutlined />} onClick={() => setIsCreateModalOpen(true)}>
            Add role
          </Button>
        }
      >
        <Table<RoleExtendedDto>
          dataSource={roles}
          columns={withMobileLabels<RoleExtendedDto>(
            roleColumns.map((col) => {
              if (!ROLE_SORTABLE_COLS.includes(col.key)) {
                return { ...col, sortOrder: undefined }
              }

              return { ...col, sorter: true, sortOrder: col.key === sortField ? sortOrder : undefined }
            }),
          )}
          rowKey="uid"
          loading={isRolesLoading || isRolesFetching}
          pagination={{
            current: currentPage,
            pageSize: currentSize,
            total: rolesResponse?.totalCount || 0,
            showSizeChanger: true,
          }}
          onChange={handleTableChange}
          onRow={(record) => ({
            onClick: () => router.navigate({ to: "/organization/roles/$uid", params: { uid: record.uid } }),
          })}
          scroll={{ x: "max-content" }}
          className={`roles-table ${MOBILE_CARDS_TABLE_CLASS}`}
          locale={{
            emptyText: <Empty description="No roles found" />,
            triggerAsc: "Sort ASC",
            triggerDesc: "Sort DESC",
            cancelSort: "Cancel sort",
          }}
        />
      </OrganizationTabsCard>
      <RoleFormModal
        open={isCreateModalOpen}
        isSaving={createRoleMutation.isPending}
        onSave={handleCreate}
        onCancel={() => setIsCreateModalOpen(false)}
      />
    </>
  )
}

export default RolesPage
