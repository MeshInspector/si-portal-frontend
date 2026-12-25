import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { App as AntApp, Button, Card, Empty, Table, Typography } from "antd"
import { useCallback, useEffect, useMemo, useState } from "react"

import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { UmsApiService } from "../../services"
import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from "../../types/constants.ts"
import type { User } from "../../types/user.ts"
import { formatDate, formatFullName } from "../../utils/format-value.util.ts"

const { Title } = Typography

interface ClientUsersCardProps {
  accountUid: string
}

const ClientUsersCard = ({ accountUid }: ClientUsersCardProps) => {
  const { modal } = AntApp.useApp()
  const { notification } = useNotifications()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(DEFAULT_PAGE)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [deletingUserUid, setDeletingUserUid] = useState<string | null>(null)

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["client-users", accountUid, page, pageSize],
    queryFn: () => UmsApiService.getAccountUsers(accountUid, page, pageSize),
  })

  // Step back when the removed user was the last row of a page above the first
  useEffect(() => {
    if (page > 1 && data && data.items.length === 0) {
      setPage(page - 1)
    }
  }, [data, page])

  const deleteUserMutation = useMutation({
    mutationFn: (uid: string) => UmsApiService.deleteUser(uid),
    onMutate: (uid) => {
      setDeletingUserUid(uid)
    },
    onSuccess: () => {
      notification.success("User removed successfully")
      queryClient.invalidateQueries({ queryKey: ["client-users", accountUid] })
    },
    onError: (err) => {
      notification.error(err as Error, "Failed to remove user")
    },
    onSettled: () => {
      setDeletingUserUid(null)
    },
  })

  const handleRemoveUser = useCallback(
    (user: User) => {
      modal.confirm({
        title: "Remove user",
        content: `Are you sure you want to permanently delete ${user.email}? This deletes the user and their sign-in access everywhere and cannot be undone.`,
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
        render: (_: unknown, record: User) => formatFullName(record.firstName, record.lastName) || "-",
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
        render: (value: string[] | undefined) => (value?.length ? value.join(", ") : "-"),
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
            disabled={record.systemUser}
            onClick={() => handleRemoveUser(record)}
            loading={deletingUserUid === record.uid}
          >
            Remove
          </Button>
        ),
      },
    ],
    [deletingUserUid, handleRemoveUser],
  )

  return (
    <Card
      classNames={{ root: "client-section-card page-card", body: "page-card-body" }}
      title={
        <Title level={5} className="client-section-title">
          Users
        </Title>
      }
    >
      <Table<User>
        dataSource={data?.items ?? []}
        columns={columns}
        rowKey="uid"
        loading={isLoading || isFetching}
        scroll={{ x: "max-content" }}
        pagination={{
          current: page,
          pageSize,
          total: data?.totalCount ?? 0,
          showSizeChanger: true,
          onChange: (nextPage, nextSize) => {
            setPage(nextSize !== pageSize ? DEFAULT_PAGE : nextPage)
            setPageSize(nextSize)
          },
        }}
        classNames={{ pagination: { root: "page-table-pagination" } }}
        locale={{ emptyText: <Empty description="No users have joined yet" /> }}
      />
    </Card>
  )
}

export default ClientUsersCard
