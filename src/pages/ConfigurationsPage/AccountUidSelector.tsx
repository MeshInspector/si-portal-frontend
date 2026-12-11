import { Select } from "antd"
import { useMemo } from "react"

import { useAccounts } from "../../hooks/use-accounts.hook.ts"
import { DEBOUNCE_MIN_LENGTH } from "../../types/constants.ts"

const { Option } = Select

interface AccountUidSelectorProps {
  value?: string
  /** antd styles a filled field itself, which a stylesheet rule cannot outrank. */
  filled?: boolean
  onSelect: (uid: string) => void
  onClear: () => void
  prefilledOption?: { uid: string; label: string }
}

const AccountUidSelector = ({ value, filled, onSelect, onClear, prefilledOption }: AccountUidSelectorProps) => {
  const { accounts, isLoading, accountSearchTerm, setAccountSearchTerm, debouncedAccountTerm } = useAccounts()

  const options = useMemo(() => {
    const base = accounts.map((a) => ({ uid: a.uid, label: a.accountName }))
    if (prefilledOption && !base.some((o) => o.uid === prefilledOption.uid)) {
      return [prefilledOption, ...base]
    }
    return base
  }, [accounts, prefilledOption])

  return (
    <Select
      className="configurations-uid-select"
      variant={filled ? "filled" : "outlined"}
      placeholder="Filter by account"
      showSearch={{
        filterOption: false,
        searchValue: accountSearchTerm,
        onSearch: setAccountSearchTerm,
      }}
      onChange={onSelect}
      notFoundContent={
        debouncedAccountTerm.length < DEBOUNCE_MIN_LENGTH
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

export default AccountUidSelector
