import { useQuery } from "@tanstack/react-query"
import { useNavigate, useSearch } from "@tanstack/react-router"
import type { TablePaginationConfig } from "antd"
import type { FilterValue, SorterResult } from "antd/es/table/interface"
import { useEffect } from "react"

import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { ConfigurationsApiService } from "../../services"
import { PERMISSION_CODES } from "../../types/auth.ts"
import type { Configuration } from "../../types/configuration.ts"
import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from "../../types/constants.ts"
import { parseSortParam, resolveTableChange } from "../../utils/sort.util.ts"
import ConfigurationsTable from "./ConfigurationsTable.tsx"

const ConfigurationsListTab = () => {
  const { notification } = useNotifications()
  const navigate = useNavigate()
  const { hasPermission, user, isFetched } = useUserPermissions()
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

  // Own configurations, until a root admin asks for everyone's. Default ones belong to no account, so
  // asking for that scope drops the narrowing instead of answering with nothing.
  const accountUid = showAll ? urlAccountUid : urlScope === "DEFAULT" ? undefined : user.accountUid || undefined
  const userUid = showAll ? urlUserUid : undefined

  const { data, isLoading, error } = useQuery({
    queryKey: [
      "configurations",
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
      ConfigurationsApiService.getConfigurations({
        type: urlScope,
        page,
        size,
        searchTerm: searchTerm || undefined,
        accountUid,
        userUid,
        sort: sort || undefined,
        versionMin: urlVersionMin,
        versionMax: urlVersionMax,
      }),
    enabled: isFetched,
  })

  useEffect(() => {
    if (error) notification.error(error as Error, "Failed to load configurations")
  }, [error, notification])

  const hasFilters = Boolean(searchTerm || urlScope || accountUid || userUid || urlVersionMin || urlVersionMax)

  const handleClearFilters = () => navigate({ to: "/configurations", search: { tab: "configurations", size } })

  const handleTableChange = (
    pagination: TablePaginationConfig,
    _filters: Record<string, FilterValue | null>,
    sorter: SorterResult<Configuration> | SorterResult<Configuration>[],
  ) => {
    const { page: newPage, size: newSize, sort: newSort } = resolveTableChange(pagination, sorter, size)
    const params: Record<string, string | number | boolean> = {
      tab: "configurations",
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

  return (
    <>
      <ConfigurationsTable
        data={data?.items ?? []}
        isLoading={isLoading}
        page={page}
        size={size}
        total={data?.totalCount ?? 0}
        sortField={sortField}
        sortOrder={sortOrder}
        searchTerm={searchTerm}
        hasFilters={hasFilters}
        onClearFilters={handleClearFilters}
        onTableChange={handleTableChange}
      />
    </>
  )
}

export default ConfigurationsListTab
