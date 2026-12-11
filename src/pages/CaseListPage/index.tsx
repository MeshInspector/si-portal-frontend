import { PlusOutlined } from "@ant-design/icons"
import { useQuery } from "@tanstack/react-query"
import { Link, useRouter, useSearch } from "@tanstack/react-router"
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Col,
  DatePicker,
  Empty,
  Input,
  Row,
  Select,
  Space,
  Spin,
  Table,
  type TablePaginationConfig,
  Tag,
  Typography,
} from "antd"
import type { Breakpoint } from "antd/es/_util/responsiveObserver"
import cn from "classnames"
import dayjs from "dayjs"
import { useEffect, useMemo } from "react"
import type { Case, CaseList } from "../../types/case.ts"

import "./styles.css"
import type { FilterValue, SorterResult } from "antd/es/table/interface"
import CaseStatusTag from "../../components/CaseStatusTag"
import CaseTypeTag from "../../components/CaseTypeTag"
import Copyable from "../../components/Copyable"
import CopyLinkButton from "../../components/CopyLinkButton"
import DataTableCell from "../../components/DataTableCell"
import TableSkeleton from "../../components/TableSkeleton/TableSkeleton.tsx"
import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { useAccounts } from "../../hooks/use-accounts.hook.ts"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { CmsApiService } from "../../services"
import { PERMISSION_CODES } from "../../types/auth.ts"
import { DEBOUNCE_MIN_LENGTH, DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from "../../types/constants.ts"
import { getRefinedCaseCode } from "../../utils/case-link.util.ts"
import { getCaseStatusColor, getCaseStatusLabel } from "../../utils/case-status.util"
import { CASE_TYPES, formatCaseType } from "../../utils/case-type.util.ts"
import { formatDateTime, formatFullName } from "../../utils/format-value.util.ts"
import { MOBILE_CARDS_TABLE_CLASS, withMobileLabels } from "../../utils/mobile-table.util.ts"

const { Title } = Typography
const { Option } = Select

const breakpoints: Breakpoint[] = ["xs", "sm", "md", "lg", "xl", "xxl"]

const tableColumnsMap: Record<string, string> = {
  doctor: "doctorFirstName",
  patient: "patientFirstName",
}

const CASE_SORTABLE_COLS = [
  "code",
  "caseName",
  "doctorFirstName",
  "patientFirstName",
  "isLocked",
  "status",
  "approvalStatus",
  "externalId",
  "createdAt",
  "updatedAt",
  "accountUid",
]

const CREATED_AT_DATE_FORMAT = "YYYY-MM-DD"

const startOfDayIso = (date?: string) => (date ? dayjs(date).startOf("day").toISOString() : undefined)

const endOfDayIso = (date?: string) => (date ? dayjs(date).endOf("day").toISOString() : undefined)

const isColumnSortable = (col: string) =>
  [
    "code",
    "caseName",
    "doctor",
    "patient",
    "isLocked",
    "status",
    "approvalStatus",
    "externalId",
    "createdAt",
    "updatedAt",
    "accountUid",
  ].includes(col)

const CaseListPage = () => {
  const router = useRouter()
  const search = useSearch({ from: "/cases/" })
  const { notification } = useNotifications()
  const current = Number(search.page) || DEFAULT_PAGE
  const pageSize = Number(search.size) || DEFAULT_PAGE_SIZE
  const sort = search.sort || ""
  const q = search.q || ""
  const caseType = search.caseType || ""
  const createdFrom = search.createdFrom
  const createdTo = search.createdTo

  const {
    accounts,
    isLoading: isSearchingAccounts,
    accountSearchTerm,
    setAccountSearchTerm,
    debouncedAccountTerm,
  } = useAccounts({ restoreSearchOnMount: true })

  const {
    hasPermission,
    user: { accountUid },
    isLoading: isPermissionsLoading,
    isFetching: isPermissionsFetching,
  } = useUserPermissions()

  const showAllAccounts = search.showAll === true && hasPermission(PERMISSION_CODES.ROOT_ADMIN)
  const selectedAccountUids = (showAllAccounts && search.accountUids) || []

  const columns = useMemo(() => {
    return [
      {
        title: "Case ID",
        dataIndex: "code",
        key: "code",
        responsive: breakpoints,
        render: (text: string, record: Case) => {
          const refinedCaseCode = getRefinedCaseCode(record)
          return (
            <>
              <DataTableCell value={text} highlighted highlight={q} />
              {refinedCaseCode && (
                <div className="case-refinement-origin">
                  Refinement for{" "}
                  <Link
                    to="/cases/$code"
                    params={{ code: refinedCaseCode }}
                    onClick={(event) => event.stopPropagation()}
                  >
                    {refinedCaseCode}
                  </Link>
                </div>
              )}
            </>
          )
        },
      },
      ...(hasPermission(PERMISSION_CODES.ROOT_ADMIN)
        ? [
            {
              title: "Account Name",
              dataIndex: "accountName",
              key: "accountName",
              render: (accountName: string | null) => <DataTableCell value={accountName} truncated />,
              responsive: breakpoints.slice(3),
              ellipsis: true,
            },
            {
              title: "Account UID",
              dataIndex: "accountUid",
              key: "accountUid",
              render: (accountUid: string) => <DataTableCell value={accountUid} truncated />,
              responsive: breakpoints.slice(3),
              ellipsis: true,
            },
          ]
        : []),
      {
        title: "Name",
        dataIndex: "caseName",
        key: "caseName",
        responsive: breakpoints,
        ellipsis: true,
        render: (text: string) => <DataTableCell value={text} highlighted highlight={q} truncated />,
      },
      {
        title: "Patient",
        dataIndex: "patientFirstName",
        key: "patient",
        render: (_: string, record: Case) => (
          <DataTableCell
            value={formatFullName(record.patientFirstName, record.patientLastName)}
            highlighted
            highlight={q}
            truncated
          />
        ),
        responsive: breakpoints.slice(1),
        ellipsis: true,
      },
      {
        title: "Doctor",
        dataIndex: "doctorFirstName",
        key: "doctor",
        render: (_: string, record: Case) => (
          <DataTableCell
            value={formatFullName(record.doctorFirstName, record.doctorLastName)}
            highlighted
            highlight={q}
            truncated
          />
        ),
        responsive: breakpoints.slice(1),
        ellipsis: true,
      },
      {
        title: "Product",
        dataIndex: "caseType",
        key: "caseType",
        render: (caseType: string | null) => <CaseTypeTag caseType={caseType} />,
        responsive: breakpoints,
        ellipsis: true,
      },
      {
        title: "External ID",
        dataIndex: "externalId",
        key: "externalId",
        render: (externalId: string | null) => <DataTableCell value={externalId} highlighted highlight={q} />,
        responsive: breakpoints.slice(2),
        ellipsis: true,
      },
      {
        title: "Locked",
        dataIndex: "isLocked",
        key: "isLocked",
        render: (_: boolean, record: Case) => (
          <Badge
            className={record.isLocked || record.isSyncing ? undefined : "case-unlocked-badge"}
            color={record.isLocked ? "red" : record.isSyncing ? "blue" : "green"}
            text={record.isLocked ? "Yes" : record.isSyncing ? "Synchronizing" : "No"}
          />
        ),
        responsive: breakpoints,
      },
      {
        title: "Status",
        dataIndex: "status",
        key: "status",
        render: (status: string | null) => <CaseStatusTag status={status} />,
        responsive: breakpoints,
        ellipsis: true,
      },
      {
        title: "Approval",
        dataIndex: "approvalStatus",
        key: "approvalStatus",
        render: (approvalStatus: string | null) =>
          approvalStatus ? (
            <Tag color={getCaseStatusColor(approvalStatus)}>{getCaseStatusLabel(approvalStatus)}</Tag>
          ) : (
            "-"
          ),
        responsive: breakpoints,
      },
      {
        title: "Created at",
        dataIndex: "createdAt",
        key: "createdAt",
        render: (date: string) => <Copyable value={date}>{formatDateTime(date)}</Copyable>,
        responsive: breakpoints.slice(2),
        ellipsis: true,
      },
      {
        title: "Updated at",
        dataIndex: "updatedAt",
        key: "updatedAt",
        render: (date: string) => <Copyable value={date}>{formatDateTime(date)}</Copyable>,
        responsive: breakpoints.slice(3),
        ellipsis: true,
      },
    ]
  }, [hasPermission, q])

  const selectedAccountUidsKey = useMemo(() => selectedAccountUids.join(","), [selectedAccountUids])

  const {
    data: caseListResponse,
    isLoading: isCasesLoading,
    error,
    isFetching: isCasesFetching,
  } = useQuery<CaseList>({
    queryKey: [
      "cases",
      current,
      pageSize,
      showAllAccounts,
      sort,
      q,
      caseType,
      createdFrom,
      createdTo,
      selectedAccountUidsKey,
    ],
    queryFn: () => {
      let accountUidsParam: string[] | undefined
      if (!showAllAccounts) {
        accountUidsParam = accountUid ? [accountUid] : undefined
      } else {
        accountUidsParam = selectedAccountUids.length > 0 ? selectedAccountUids : undefined
      }

      return CmsApiService.getCases({
        page: current,
        size: pageSize,
        sort,
        q,
        caseType: caseType || undefined,
        createdFrom: startOfDayIso(createdFrom),
        createdTo: endOfDayIso(createdTo),
        accountUids: accountUidsParam,
      })
    },
    enabled: !isPermissionsLoading && !!accountUid,
  })

  useEffect(() => {
    if (error) {
      notification.error(error, "Failed to load cases")
    }
  }, [error, notification])

  let sortField: string | undefined
  let sortOrder: "ascend" | "descend" | undefined
  if (sort) {
    const [field, order] = sort.split(",")
    sortOrder = order === "desc" ? "descend" : "ascend"

    const reverseMap = Object.fromEntries(Object.entries(tableColumnsMap).map(([key, value]) => [value, key]))
    sortField = reverseMap[field] || field
  }

  const handleTableChange = (
    tablePagination: TablePaginationConfig,
    _filters: Record<string, FilterValue | null>,
    sorter: SorterResult<Case> | SorterResult<Case>[],
  ) => {
    let page = tablePagination.current || 1
    const size = tablePagination.pageSize || DEFAULT_PAGE_SIZE

    if (size !== pageSize) {
      page = 1
    }

    let field = ""
    let order = ""
    if (!Array.isArray(sorter) && sorter && sorter.field && sorter.order) {
      field = sorter.field as string
      order = sorter.order === "descend" ? "desc" : "asc"

      field = tableColumnsMap[field] || field
    }
    const newSort = field && order ? `${field},${order}` : undefined

    const searchParams: Record<string, string | number | boolean | string[]> = { page, size }
    if (newSort) searchParams.sort = newSort
    if (q) searchParams.q = q
    if (caseType) searchParams.caseType = caseType
    if (createdFrom) searchParams.createdFrom = createdFrom
    if (createdTo) searchParams.createdTo = createdTo
    if (showAllAccounts) searchParams.showAll = true
    if (selectedAccountUids.length > 0) searchParams.accountUids = selectedAccountUids
    router.navigate({ to: "/cases", search: searchParams })
  }

  if (isPermissionsLoading || isPermissionsFetching) {
    return (
      <>
        <Row justify="center" align="middle" className="cases-loading">
          <Spin size="large" />
        </Row>
      </>
    )
  }

  return (
    <>
      <Card
        classNames={{
          root: cn("cases-table-container page-card", { loading: isCasesLoading || isCasesFetching }),
          body: "page-card-body",
        }}
        title={
          <Row justify="start" align="middle">
            <Col flex="none" className="page-title-container">
              <Space align="center" size={8}>
                <Title level={3} className="page-card-title">
                  Cases ({caseListResponse?.totalCount || 0})
                </Title>
                <CopyLinkButton type="text" />
              </Space>
            </Col>
          </Row>
        }
        extra={
          hasPermission(PERMISSION_CODES.ALLOW_CREATE_NEW_CASE) && (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => router.navigate({ to: "/cases/new" })}>
              New Case
            </Button>
          )
        }
      >
        <Row justify="start" align="middle" gutter={[16, 8]} wrap className="cases-toolbar">
          <Col className="page-search-container">
            <Input.Search
              allowClear
              placeholder="ID, Name, Doctor, Patient, External ID..."
              defaultValue={q}
              onSearch={(value) => {
                router.navigate({
                  to: "/cases",
                  search: { ...search, q: value, page: 1 },
                })
              }}
            />
          </Col>
          <Col>
            <Select
              className="case-type-filter"
              placeholder="Filter by case type"
              allowClear
              value={caseType || undefined}
              onChange={(value?: string) => {
                router.navigate({
                  to: "/cases",
                  search: { ...search, caseType: value || undefined, page: 1 },
                })
              }}
              options={CASE_TYPES.map((type) => ({ value: type, label: formatCaseType(type) }))}
            />
          </Col>
          <Col>
            <DatePicker.RangePicker
              className="created-at-filter"
              placeholder={["Created from", "Created to"]}
              allowEmpty={[true, true]}
              format={CREATED_AT_DATE_FORMAT}
              value={[createdFrom ? dayjs(createdFrom) : null, createdTo ? dayjs(createdTo) : null]}
              onChange={(dates) => {
                router.navigate({
                  to: "/cases",
                  search: {
                    ...search,
                    createdFrom: dates?.[0]?.format(CREATED_AT_DATE_FORMAT),
                    createdTo: dates?.[1]?.format(CREATED_AT_DATE_FORMAT),
                    page: 1,
                  },
                })
              }}
            />
          </Col>
          <Col flex="auto" className="cases-toolbar-spacer" />
          {hasPermission(PERMISSION_CODES.ROOT_ADMIN) && showAllAccounts && (
            <Col>
              <Select
                className="filterInput"
                placeholder="Filter by account"
                mode="multiple"
                showSearch={{
                  filterOption: false,
                  searchValue: accountSearchTerm,
                  onSearch: (value) => setAccountSearchTerm(value),
                }}
                onChange={(value: string[]) => {
                  router.navigate({
                    to: "/cases",
                    search: { ...search, accountUids: value.length > 0 ? value : undefined, page: 1 },
                  })
                }}
                notFoundContent={
                  debouncedAccountTerm.length < DEBOUNCE_MIN_LENGTH
                    ? `Type at least ${DEBOUNCE_MIN_LENGTH} characters to search`
                    : undefined
                }
                loading={isSearchingAccounts}
                allowClear
                value={selectedAccountUids}
                maxTagCount={1}
                maxTagTextLength={16}
                maxTagPlaceholder={(omitted) => `+${omitted.length}`}
              >
                {accounts.map((account) => (
                  <Option key={account.uid} value={account.uid}>
                    {account.accountName}
                  </Option>
                ))}
              </Select>
            </Col>
          )}
          {hasPermission(PERMISSION_CODES.ROOT_ADMIN) && (
            <Col>
              <Checkbox
                className="show-all-accounts-checkbox"
                checked={showAllAccounts}
                onChange={() => {
                  router.navigate({
                    to: "/cases",
                    search: { ...search, showAll: showAllAccounts ? undefined : true, accountUids: undefined, page: 1 },
                  })
                }}
              >
                Show All Accounts
              </Checkbox>
            </Col>
          )}
        </Row>
        {isCasesLoading || isCasesFetching ? (
          <TableSkeleton columns={columns} sortableColumns={CASE_SORTABLE_COLS} />
        ) : (
          <Table<Case>
            dataSource={caseListResponse?.items || []}
            columns={withMobileLabels(
              columns.map((col) => {
                if (!isColumnSortable(col.key)) {
                  return { ...col, sortOrder: undefined }
                }

                if (tableColumnsMap[col.key]) {
                  return {
                    ...col,
                    sorter: true,
                    sortOrder: col.key === sortField ? sortOrder : undefined,
                    dataIndex: tableColumnsMap[col.key],
                  }
                }

                return { ...col, sorter: true, sortOrder: col.key === sortField ? sortOrder : undefined }
              }),
            )}
            rowKey="code"
            pagination={{
              current,
              pageSize,
              total: caseListResponse?.totalCount,
              showSizeChanger: true,
              showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} items`,
            }}
            scroll={{ x: "max-content" }}
            onChange={handleTableChange}
            showSorterTooltip
            classNames={{
              root: cn("cases-table", MOBILE_CARDS_TABLE_CLASS),
              pagination: {
                root: "page-table-pagination",
              },
            }}
            onRow={(record) => ({
              onClick: () => router.navigate({ to: `/cases/${record.code}` }),
            })}
            locale={{
              emptyText: <Empty description="No cases found" />,
              triggerAsc: "Sort ASC",
              triggerDesc: "Sort DESC",
              cancelSort: "Cancel sort",
            }}
          />
        )}
      </Card>
    </>
  )
}

export default CaseListPage
