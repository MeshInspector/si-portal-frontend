import { useQuery } from "@tanstack/react-query"
import { Card, Empty, Table, Typography } from "antd"
import { useState } from "react"

import { UmsApiService } from "../../services"
import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from "../../types/constants.ts"
import type { User } from "../../types/user.ts"
import { formatDate, formatFullName } from "../../utils/format-value.util.ts"

const { Title } = Typography

const columns = [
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
]

interface ClientUsersCardProps {
  accountUid: string
}

const ClientUsersCard = ({ accountUid }: ClientUsersCardProps) => {
  const [page, setPage] = useState(DEFAULT_PAGE)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["client-users", accountUid, page, pageSize],
    queryFn: () => UmsApiService.getAccountUsers(accountUid, page, pageSize),
  })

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
