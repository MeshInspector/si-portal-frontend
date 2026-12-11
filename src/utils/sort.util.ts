import type { TablePaginationConfig } from "antd"
import type { SorterResult } from "antd/es/table/interface"

import { DEFAULT_PAGE } from "../types/constants.ts"

export const parseSortParam = (
  sort: string,
): { sortField: string | undefined; sortOrder: "ascend" | "descend" | undefined } => {
  if (!sort) return { sortField: undefined, sortOrder: undefined }
  const [field, order] = sort.split(",")
  return {
    sortField: field,
    sortOrder: order === "desc" ? "descend" : "ascend",
  }
}

export const buildSortParam = (field: string, order: "ascend" | "descend"): string =>
  `${field},${order === "descend" ? "desc" : "asc"}`

export const resolveTableChange = <T>(
  pagination: TablePaginationConfig,
  sorter: SorterResult<T> | SorterResult<T>[],
  currentSize: number,
): { page: number; size: number; sort?: string } => {
  const size = pagination.pageSize || currentSize
  const page = pagination.pageSize !== currentSize ? DEFAULT_PAGE : pagination.current || DEFAULT_PAGE
  // the column key is the field the service sorts by; dataIndex can be a frontend-only name
  const singleSorter = Array.isArray(sorter) ? undefined : sorter
  const field = singleSorter?.columnKey ?? singleSorter?.field
  const sort = field && singleSorter?.order ? buildSortParam(field as string, singleSorter.order) : undefined
  return { page, size, sort }
}
