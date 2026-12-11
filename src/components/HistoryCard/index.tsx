import { useQuery } from "@tanstack/react-query"
import { Empty, Input, Table } from "antd"
import type { SorterResult, TablePaginationConfig } from "antd/es/table/interface"
import type React from "react"
import { useEffect, useMemo, useState } from "react"
import { useNotifications } from "../../hooks/use-notifications.hook"
import { CmsApiService } from "../../services"
import TableSkeleton from "../TableSkeleton/TableSkeleton"
import "./styles.css"
import type { CaseHistoryItem } from "../../services/cms-api.service.ts"
import { formatDateTime } from "../../utils/format-value.util.ts"
import { MOBILE_CARDS_TABLE_CLASS, withMobileLabels } from "../../utils/mobile-table.util.ts"

interface HistoryCardProps {
  caseCode: string
}

const DEFAULT_PAGE = 1
const DEFAULT_PAGE_SIZE = 10
const SORTABLE_COLUMN = ["createdAt"]
const DEBOUNCE_MS = 500

function parseSort(sort: string) {
  if (!sort) return { sortField: undefined, sortOrder: undefined as "ascend" | "descend" | undefined }

  const [field, dir] = sort.split(",")
  return {
    sortField: field,
    sortOrder: dir === "desc" ? "descend" : "ascend",
  }
}

const HistoryCard: React.FC<HistoryCardProps> = ({ caseCode }) => {
  const { notification } = useNotifications()
  const [page, setPage] = useState(DEFAULT_PAGE)
  const [size, setSize] = useState(DEFAULT_PAGE_SIZE)
  const [sort, setSort] = useState("")
  const { sortField, sortOrder } = parseSort(sort)

  const [inputKeyword, setInputKeyword] = useState("")
  const [keywordFilter, setKeywordFilter] = useState("")

  const {
    data: historyData,
    isLoading,
    isFetching,
    error,
  } = useQuery({
    queryKey: ["case-history", caseCode, page, size, sort, keywordFilter],
    queryFn: () =>
      CmsApiService.getCaseHistory(caseCode, {
        page,
        size,
        sort: sort || undefined,
        searchTerm: keywordFilter && keywordFilter.trim() !== "" ? keywordFilter.trim() : undefined,
      }),
    enabled: !!caseCode,
    placeholderData: (prev) => prev,
  })

  useEffect(() => {
    if (error) {
      notification.error(error as Error, "Failed to load case history")
    }
  }, [error, notification])

  useEffect(() => {
    const timer = setTimeout(() => {
      setKeywordFilter(inputKeyword)
      setPage(DEFAULT_PAGE)
    }, DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [inputKeyword])

  const historyColumns = useMemo(
    () => [
      {
        title: "Created at",
        dataIndex: "createdAt",
        key: "createdAt",
        sorter: true,
        sortOrder: sortField === "createdAt" ? (sortOrder as "ascend" | "descend") : undefined,
        render: (value: string) => formatDateTime(value),
      },
      {
        title: "Actor",
        dataIndex: "actorFullName",
        key: "actorFullName",
      },
      {
        title: "Action",
        dataIndex: "actionDescription",
        key: "actionDescription",
      },
    ],
    [sortField, sortOrder],
  )

  const handleChange = (
    pagination: TablePaginationConfig,
    _filters: Record<string, unknown>,
    sorter: SorterResult<CaseHistoryItem> | SorterResult<CaseHistoryItem>[],
  ) => {
    setPage(pagination.current || DEFAULT_PAGE)
    setSize(pagination.pageSize || DEFAULT_PAGE_SIZE)

    if (!Array.isArray(sorter) && sorter.field && sorter.order) {
      const order = sorter.order === "descend" ? "desc" : "asc"
      setSort(`${sorter.field},${order}`)
    } else {
      setSort("")
    }
  }

  return (
    <div className="historycard-panel">
      <div className="historycard-header">
        <div className="history-title">History ({historyData?.totalCount || 0})</div>
        <div className="historycard-filter">
          <Input
            placeholder="Filter by keyword"
            value={inputKeyword}
            onChange={(event) => setInputKeyword(event.target.value)}
            allowClear
          />
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton columns={historyColumns} rowCount={3} sortableColumns={SORTABLE_COLUMN} />
      ) : (
        <Table
          dataSource={historyData?.items || []}
          columns={withMobileLabels<CaseHistoryItem>(historyColumns)}
          rowKey="uid"
          className={MOBILE_CARDS_TABLE_CLASS}
          loading={isFetching}
          onChange={handleChange}
          pagination={{
            current: page,
            pageSize: size,
            total: historyData?.totalCount || 0,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} items`,
            pageSizeOptions: ["10", "50", "100"],
          }}
          scroll={{ x: "max-content" }}
          locale={{
            emptyText: <Empty description="No history yet" />,
          }}
        />
      )}
    </div>
  )
}

export default HistoryCard
