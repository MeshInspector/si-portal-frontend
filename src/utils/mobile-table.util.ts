import type { TableColumnType } from "antd"
import type { HTMLAttributes } from "react"

export const MOBILE_CARDS_TABLE_CLASS = "mobile-cards-table"

export const withMobileLabels = <T>(columns: TableColumnType<T>[]): TableColumnType<T>[] =>
  columns.map((column) => ({
    ...column,
    onCell: (record: T, index?: number) =>
      ({
        ...column.onCell?.(record, index),
        "data-label": typeof column.title === "string" ? column.title : undefined,
      }) as HTMLAttributes<HTMLElement>,
  }))
