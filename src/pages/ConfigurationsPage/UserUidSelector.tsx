import { Select } from "antd"
import { useMemo } from "react"

import { useUsers } from "../../hooks/use-users.hook.ts"
import { DEBOUNCE_MIN_LENGTH } from "../../types/constants.ts"

const { Option } = Select

interface UserUidSelectorProps {
  value?: string
  /** antd styles a filled field itself, which a stylesheet rule cannot outrank. */
  filled?: boolean
  onSelect: (uid: string) => void
  onClear: () => void
  prefilledOption?: { uid: string; label: string }
}

const UserUidSelector = ({ value, filled, onSelect, onClear, prefilledOption }: UserUidSelectorProps) => {
  const { users, isLoading, userSearchTerm, setUserSearchTerm, debouncedUserTerm } = useUsers({ searchAllUsers: true })

  const options = useMemo(() => {
    const base = users.map((u) => ({ uid: u.uid, label: u.email }))
    if (prefilledOption && !base.some((o) => o.uid === prefilledOption.uid)) {
      return [prefilledOption, ...base]
    }
    return base
  }, [users, prefilledOption])

  return (
    <Select
      className="configurations-uid-select"
      variant={filled ? "filled" : "outlined"}
      placeholder="Filter by user"
      showSearch={{
        filterOption: false,
        searchValue: userSearchTerm,
        onSearch: setUserSearchTerm,
      }}
      onChange={onSelect}
      notFoundContent={
        debouncedUserTerm.length < DEBOUNCE_MIN_LENGTH
          ? `Type at least ${DEBOUNCE_MIN_LENGTH} characters to search`
          : undefined
      }
      loading={isLoading}
      allowClear
      value={value}
      onClear={onClear}
    >
      {options.map((opt) => (
        <Option key={opt.uid} value={opt.uid}>
          {opt.label}
        </Option>
      ))}
    </Select>
  )
}

export default UserUidSelector
