import { useQuery } from "@tanstack/react-query"
import { useNavigate, useSearch } from "@tanstack/react-router"
import type { TablePaginationConfig } from "antd"
import type { FilterValue, SorterResult } from "antd/es/table/interface"
import { useEffect } from "react"

import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { EffectiveConfigurationsApiService } from "../../services"
import { PERMISSION_CODES } from "../../types/auth.ts"
import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from "../../types/constants.ts"
import type { EffectiveConfiguration } from "../../types/effective-configuration.ts"
import { parseSortParam, resolveTableChange } from "../../utils/sort.util.ts"
import EffectiveConfigurationsTable from "./EffectiveConfigurationsTable.tsx"

const EffectiveTab = () => {
  const navigate = useNavigate()
  const { notification } = useNotifications()
  const { user, hasPermission } = useUserPermissions()
  const {
    page: urlPage,
    showAll: urlShowAll,
    size: urlSize,
    searchTerm: urlSearchTerm,
    sort: urlSort,
    versionMin: urlVersionMin,
    versionMax: urlVersionMax,
    strategy: urlStrategy,
    targetAccountUid: urlTargetAccountUid,
    targetUserUid: urlTargetUserUid,
  } = useSearch({ from: "/configurations/" })

  const page = urlPage || DEFAULT_PAGE
  const size = urlSize || DEFAULT_PAGE_SIZE
  const searchTerm = urlSearchTerm || ""
  const sort = urlSort || ""
  const { sortField, sortOrder } = parseSortParam(sort)
  const showAll = urlShowAll === true && hasPermission(PERMISSION_CODES.ROOT_ADMIN)

  // Same rule as the other two tabs: resolutions for my own account, until a root admin widens it.
  const targetAccountUid = showAll ? urlTargetAccountUid : user.accountUid || undefined
  const targetUserUid = showAll ? urlTargetUserUid : undefined

  const { data, isLoading, isFetched, error } = useQuery({
    queryKey: [
      "effective-configurations",
      page,
      size,
      searchTerm,
      sort,
      urlVersionMin,
      urlVersionMax,
      urlStrategy,
      targetAccountUid,
      targetUserUid,
    ],
    queryFn: () =>
      EffectiveConfigurationsApiService.list({
        page,
        size,
        searchTerm: searchTerm || undefined,
        sort: sort || undefined,
        requestedMaxVersionMin: urlVersionMin,
        requestedMaxVersionMax: urlVersionMax,
        strategy: urlStrategy,
        targetAccountUid,
        targetUserUid,
      }),
  })

  const hasActiveFilters = Boolean(
    searchTerm || urlVersionMin || urlVersionMax || urlStrategy || urlTargetAccountUid || urlTargetUserUid,
  )

  const handleClearFilters = () => {
    navigate({ to: "/configurations", search: { tab: "effective", page: DEFAULT_PAGE, size } })
  }

  useEffect(() => {
    if (error) notification.error(error as Error, "Failed to load effective configurations")
  }, [error, notification])

  const handleTableChange = (
    pagination: TablePaginationConfig,
    _filters: Record<string, FilterValue | null>,
    sorter: SorterResult<EffectiveConfiguration> | SorterResult<EffectiveConfiguration>[],
  ) => {
    const { page: newPage, size: newSize, sort: newSort } = resolveTableChange(pagination, sorter, size)
    const params: Record<string, string | number> = { tab: "effective", page: newPage, size: newSize }
    if (searchTerm) params.searchTerm = searchTerm
    if (newSort) params.sort = newSort
    if (urlVersionMin) params.versionMin = urlVersionMin
    if (urlVersionMax) params.versionMax = urlVersionMax
    if (urlStrategy) params.strategy = urlStrategy
    if (urlTargetAccountUid) params.targetAccountUid = urlTargetAccountUid
    if (urlTargetUserUid) params.targetUserUid = urlTargetUserUid
    navigate({ to: "/configurations", search: params })
  }

  return (
    <>
      <EffectiveConfigurationsTable
        data={data?.items ?? []}
        isLoading={isLoading}
        isInitialLoad={isLoading && !isFetched}
        page={page}
        size={size}
        total={data?.totalCount ?? 0}
        searchTerm={searchTerm}
        sortField={sortField}
        sortOrder={sortOrder}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={handleClearFilters}
        onTableChange={handleTableChange}
      />
    </>
  )
}

export default EffectiveTab
