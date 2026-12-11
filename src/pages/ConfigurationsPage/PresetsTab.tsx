import { useQuery } from "@tanstack/react-query"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { Table, type TablePaginationConfig, Tag } from "antd"
import type { FilterValue, SorterResult } from "antd/es/table/interface"
import { useEffect } from "react"
import HighlightedText from "../../components/HighlightedText"
import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { ConfigurationSetsApiService } from "../../services"
import { PERMISSION_CODES } from "../../types/auth.ts"
import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from "../../types/constants.ts"
import { formatDateTime } from "../../utils/format-value.util.ts"
import { MOBILE_CARDS_TABLE_CLASS, withMobileLabels } from "../../utils/mobile-table.util.ts"
import { type Preset, toPreset } from "../../utils/preset.util.ts"
import { parseSortParam, resolveTableChange } from "../../utils/sort.util.ts"
import ListEmptyState from "./ListEmptyState.tsx"

const SCOPE_COLORS: Record<string, string> = { DEFAULT: "default", ACCOUNT: "blue", USER: "green" }

const PresetsTab = () => {
  const { notification } = useNotifications()
  const navigate = useNavigate()
  const { user, hasPermission } = useUserPermissions()
  const {
    page: urlPage,
    size: urlSize,
    searchTerm: urlSearchTerm,
    sort: urlSort,
    scope: urlScope,
    showAll: urlShowAll,
    accountUid: urlAccountUid,
    userUid: urlUserUid,
    versionMin: urlVersionMin,
    versionMax: urlVersionMax,
  } = useSearch({ from: "/configurations/" })

  const page = urlPage || DEFAULT_PAGE
  const size = urlSize || DEFAULT_PAGE_SIZE
  const searchTerm = urlSearchTerm || ""
  const sort = urlSort || ""
  const isRootAdmin = hasPermission(PERMISSION_CODES.ROOT_ADMIN)
  const showAll = urlShowAll === true && isRootAdmin
  const { sortField, sortOrder } = parseSortParam(sort)

  // Own presets, until a root admin asks for everyone's. A DEFAULT preset belongs to no account, so
  // asking for that scope drops the narrowing instead of answering with nothing.
  const accountUid = showAll ? urlAccountUid : urlScope === "DEFAULT" ? undefined : user.accountUid || undefined
  const userUid = showAll ? urlUserUid : undefined

  const { data, isLoading, error } = useQuery({
    queryKey: [
      "configuration-sets",
      urlScope,
      page,
      size,
      searchTerm,
      sort,
      accountUid,
      userUid,
      urlVersionMin,
      urlVersionMax,
    ],
    queryFn: () =>
      ConfigurationSetsApiService.getConfigurationSets({
        type: urlScope,
        page,
        size,
        searchTerm: searchTerm || undefined,
        accountUid,
        userUid,
        sort: sort || undefined,
        versionMin: urlVersionMin,
        versionMax: urlVersionMax,
      }).then((response) => ({ ...response, items: response.items.map(toPreset) })),
  })

  useEffect(() => {
    if (error) notification.error(error as Error, "Failed to load presets")
  }, [error, notification])

  const handleTableChange = (
    pagination: TablePaginationConfig,
    _filters: Record<string, FilterValue | null>,
    sorter: SorterResult<Preset>,
  ) => {
    const { page: newPage, size: newSize, sort: newSort } = resolveTableChange(pagination, sorter, size)
    const params: Record<string, string | number | boolean> = {
      tab: "presets",
      page: newPage,
      size: newSize,
    }
    if (urlScope) params.scope = urlScope
    if (searchTerm) params.searchTerm = searchTerm
    if (newSort) params.sort = newSort
    if (showAll) params.showAll = true
    if (urlAccountUid) params.accountUid = urlAccountUid
    if (urlUserUid) params.userUid = urlUserUid
    if (urlVersionMin) params.versionMin = urlVersionMin
    if (urlVersionMax) params.versionMax = urlVersionMax
    navigate({ to: "/configurations", search: params })
  }

  const hasFilters = Boolean(searchTerm || urlScope || accountUid || userUid || urlVersionMin || urlVersionMax)

  const handleClearFilters = () => navigate({ to: "/configurations", search: { tab: "presets", size } })

  const columns = [
    {
      title: "Preset Name",
      dataIndex: "name",
      key: "name",
      sorter: true,
      render: (value: string) => <HighlightedText text={value} highlight={searchTerm} />,
    },
    { title: "Version", dataIndex: "version", key: "version", width: 120, sorter: true },
    {
      title: "Scope",
      dataIndex: "scope",
      // the key is the field the service sorts by, which is its name for the scope
      key: "type",
      sorter: true,
      render: (value: string) => <Tag color={SCOPE_COLORS[value.toUpperCase()]}>{value.toUpperCase()}</Tag>,
    },
    {
      title: "Updated",
      dataIndex: "updatedAt",
      key: "modifiedAt",
      sorter: true,
      render: (value: string) => formatDateTime(value),
    },
  ].map((column) => ({ ...column, sortOrder: column.key === sortField ? sortOrder : undefined }))

  return (
    <Table<Preset>
      rowKey="uid"
      className={`presets-table ${MOBILE_CARDS_TABLE_CLASS}`}
      columns={withMobileLabels<Preset>(columns)}
      dataSource={data?.items ?? []}
      loading={isLoading}
      onRow={({ uid }) => ({ onClick: () => navigate({ to: "/configurations/presets/$uid", params: { uid } }) })}
      pagination={{
        current: page,
        pageSize: size,
        total: data?.totalCount ?? 0,
        showSizeChanger: true,
        showTotal: (count, range) => `${range[0]}-${range[1]} of ${count}`,
      }}
      onChange={(pagination, filters, sorter) => handleTableChange(pagination, filters, sorter as SorterResult<Preset>)}
      scroll={{ x: "max-content" }}
      locale={{
        emptyText: <ListEmptyState entity="presets" hasFilters={hasFilters} onClearFilters={handleClearFilters} />,
        triggerAsc: "Sort ASC",
        triggerDesc: "Sort DESC",
        cancelSort: "Cancel sort",
      }}
    />
  )
}

export default PresetsTab
