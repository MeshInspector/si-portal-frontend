import { PlusOutlined } from "@ant-design/icons"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { Button, Card, Col, Empty, Input, Row, Space, Table, Tabs, Tag, Typography } from "antd"
import type { TablePaginationConfig } from "antd/es/table/interface"
import { useEffect, useState } from "react"

import "./styles.css"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { AmsApiService, UmsApiService } from "../../services"
import type { AccountWithOwner, CreateSubAccountRequest } from "../../types/account.ts"
import { DEBOUNCE_TYPING_TIMEOUT, DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from "../../types/constants.ts"
import { formatFullName } from "../../utils/format-value.util.ts"
import OnboardClientModal from "./OnboardClientModal.tsx"
import SpendSummaryTab from "./SpendSummaryTab"

const { Title } = Typography

const formatCredits = (value: number | string | undefined) => {
  const num = Number(value)
  return Number.isNaN(num) ? "—" : num.toFixed(0)
}

const columns = [
  {
    title: "Client",
    dataIndex: "accountName",
    key: "accountName",
    ellipsis: true,
  },
  {
    title: "Owner",
    key: "owner",
    ellipsis: true,
    render: (_: unknown, record: AccountWithOwner) =>
      formatFullName(record.ownerFirstName, record.ownerLastName) || record.ownerEmail || "—",
  },
  {
    title: "Plan",
    key: "plan",
    ellipsis: true,
    render: (_: unknown, record: AccountWithOwner) => record.billingState?.planName ?? "—",
  },
  {
    title: "Credits",
    key: "credits",
    align: "right" as const,
    render: (_: unknown, record: AccountWithOwner) =>
      record.billingState ? formatCredits(record.billingState.balanceSnapshot) : "—",
  },
  {
    title: "Status",
    dataIndex: "disabled",
    key: "disabled",
    render: (disabled: boolean) => (disabled ? <Tag color="red">Disabled</Tag> : <Tag color="green">Active</Tag>),
  },
]

const ClientsListPage = () => {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const search = useSearch({ from: "/clients/" })
  const { notification } = useNotifications()
  const [isOnboardModalOpen, setIsOnboardModalOpen] = useState(false)

  const activeTab = search.tab ?? "clients"
  const currentSearchTerm = search.searchTerm || ""
  const currentPage = search.page || DEFAULT_PAGE
  const currentSize = search.size || DEFAULT_PAGE_SIZE
  const [inputValue, setInputValue] = useState(currentSearchTerm)

  useEffect(() => {
    setInputValue(currentSearchTerm)
  }, [currentSearchTerm])

  useEffect(() => {
    const timer = setTimeout(() => {
      const value = inputValue.trim()
      if (value === currentSearchTerm) return
      navigate({
        to: "/clients",
        search: { page: DEFAULT_PAGE, size: currentSize, searchTerm: value || undefined },
      })
    }, DEBOUNCE_TYPING_TIMEOUT)

    return () => clearTimeout(timer)
  }, [currentSearchTerm, inputValue, navigate, currentSize])

  const { data, isLoading, isFetching, error } = useQuery({
    queryKey: ["sub-accounts", currentSearchTerm],
    queryFn: () => UmsApiService.getSubAccounts(currentSearchTerm),
    enabled: activeTab === "clients",
  })

  useEffect(() => {
    if (error) {
      notification.error(error, "Failed to load clients")
    }
  }, [error, notification])

  const onboardClientMutation = useMutation({
    mutationFn: (request: CreateSubAccountRequest) => AmsApiService.createSubAccount(request),
    onSuccess: (response) => {
      setIsOnboardModalOpen(false)
      notification.success(
        `${response.accountName} is ready`,
        `${response.invitations.length} invitation${response.invitations.length === 1 ? "" : "s"} sent`,
      )
      if (!response.billingProfileCreated) {
        notification.warning("Billing profile was not created", "Contact support to finish the client billing setup")
      }
      queryClient.invalidateQueries({ queryKey: ["sub-accounts"] })
    },
    onError: (err: Error) => {
      notification.error(err, "Failed to onboard the client")
    },
  })

  const handleTableChange = (tablePagination: TablePaginationConfig) => {
    let page = tablePagination.current || DEFAULT_PAGE
    const size = tablePagination.pageSize || DEFAULT_PAGE_SIZE
    if (size !== currentSize) page = DEFAULT_PAGE
    navigate({ to: "/clients", search: { page, size, searchTerm: currentSearchTerm || undefined } })
  }

  const handleTabChange = (key: string) => {
    navigate({ to: "/clients", search: { tab: key === "summary" ? "summary" : undefined } })
  }

  const clientsTable = (
    <Table<AccountWithOwner>
      dataSource={data?.items ?? []}
      columns={columns}
      rowKey="uid"
      loading={isLoading || isFetching}
      scroll={{ x: "max-content" }}
      className="clients-table"
      pagination={{
        current: currentPage,
        pageSize: currentSize,
        showSizeChanger: true,
      }}
      onChange={handleTableChange}
      onRow={(record) => ({
        onClick: () => navigate({ to: "/clients/$accountUid", params: { accountUid: record.uid } }),
      })}
      locale={{
        emptyText: <Empty description="No clients yet. Onboard your first client to get started." />,
      }}
    />
  )

  return (
    <>
      <Card
        classNames={{ root: "page-card", body: "page-card-body" }}
        title={
          <Row justify="start" align="middle">
            <Col flex="none" className="page-title-container">
              <Title level={3} className="page-card-title">
                My Clients
              </Title>
            </Col>
          </Row>
        }
        extra={
          activeTab === "clients" && (
            <Space>
              <Input.Search
                allowClear
                placeholder="Client name"
                value={inputValue}
                onChange={(event) => setInputValue(event.target.value)}
                className="clients-search"
              />
              <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsOnboardModalOpen(true)}>
                Onboard New Client
              </Button>
            </Space>
          )
        }
      >
        <Tabs
          activeKey={activeTab}
          onChange={handleTabChange}
          destroyOnHidden
          items={[
            { key: "clients", label: "Clients", children: clientsTable },
            { key: "summary", label: "Spend summary", children: <SpendSummaryTab /> },
          ]}
        />
      </Card>
      <OnboardClientModal
        open={isOnboardModalOpen}
        isLoading={onboardClientMutation.isPending}
        onCancel={() => setIsOnboardModalOpen(false)}
        onSubmit={(request) => onboardClientMutation.mutate(request)}
      />
    </>
  )
}

export default ClientsListPage
