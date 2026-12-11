import { Button, Empty } from "antd"

interface ListEmptyStateProps {
  /** Plural, lowercase: "presets", "configurations". */
  entity: string
  hasFilters: boolean
  onClearFilters: () => void
}

/** Tells "nothing here yet" apart from "your filters matched nothing", and offers the way back. */
const ListEmptyState = ({ entity, hasFilters, onClearFilters }: ListEmptyStateProps) =>
  hasFilters ? (
    <Empty description={`No ${entity} match these filters`}>
      <Button type="primary" onClick={onClearFilters}>
        Clear filters
      </Button>
    </Empty>
  ) : (
    <Empty description={`No ${entity} found`} />
  )

export default ListEmptyState
