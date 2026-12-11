import { useMutation, useQuery } from "@tanstack/react-query"
import { App as AntApp, Button, Select, Space } from "antd"
import type React from "react"
import { useEffect, useState } from "react"
import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"

import { CmsApiService, UmsApiService } from "../../services"
import type { Account } from "../../types/account.ts"
import "./styles.css"

const { Option } = Select

const DEBOUNCE_TYPING_TIMEOUT = 300
const DEBOUNCE_MIN_LENGTH = 3
const ACCOUNTS_PAGE_SIZE = 300
const DEFAULT_PAGE = 1

interface CaseCopyActionsProps {
  caseCode: string
}

const CaseCopyActions: React.FC<CaseCopyActionsProps> = ({ caseCode }) => {
  const { message } = AntApp.useApp()
  const { notification } = useNotifications()
  const { user } = useUserPermissions()

  const [accountSearchTerm, setAccountSearchTerm] = useState<string>("")
  const [debouncedAccountTerm, setDebouncedAccountTerm] = useState<string>("")
  const [selectedAccountUid, setSelectedAccountUid] = useState<string | undefined>(undefined)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedAccountTerm(accountSearchTerm), DEBOUNCE_TYPING_TIMEOUT)
    return () => clearTimeout(timer)
  }, [accountSearchTerm])

  const { data: searchedAccounts, isLoading: isSearchingAccounts } = useQuery({
    queryKey: ["accounts", debouncedAccountTerm, ACCOUNTS_PAGE_SIZE],
    queryFn: () => UmsApiService.getAccounts(DEFAULT_PAGE, ACCOUNTS_PAGE_SIZE, debouncedAccountTerm),
    enabled: debouncedAccountTerm.length >= DEBOUNCE_MIN_LENGTH,
  })

  const accounts: Account[] = searchedAccounts?.items ?? []

  const accountOptions: Pick<Account, "uid" | "accountName">[] =
    debouncedAccountTerm.length >= DEBOUNCE_MIN_LENGTH
      ? accounts
      : user.accountUid
        ? [{ uid: user.accountUid, accountName: `${user.accountName} (your account)` }]
        : []

  const copyCaseToAccountMutation = useMutation({
    mutationFn: ({ caseCode, targetAccountUid }: { caseCode: string; targetAccountUid: string }) =>
      CmsApiService.copyCaseToAccount(caseCode, targetAccountUid),
    onSuccess: (newCase) => {
      message.success(`Case copied successfully to account. New case ID: ${newCase.code}`)
      setSelectedAccountUid(undefined)
      setAccountSearchTerm("")
    },
    onError: (error) => {
      notification.error(error, "Failed to copy case to account")
    },
  })

  const handleCopyToAccount = () => {
    copyCaseToAccountMutation.mutate({ caseCode, targetAccountUid: selectedAccountUid! })
  }

  return (
    <Space wrap>
      <Select
        placeholder="Select account"
        showSearch={{
          filterOption: false,
          onSearch: (value) => setAccountSearchTerm(value),
        }}
        onChange={(value) => setSelectedAccountUid(value)}
        notFoundContent={
          debouncedAccountTerm.length < DEBOUNCE_MIN_LENGTH
            ? `Type at least ${DEBOUNCE_MIN_LENGTH} characters to search`
            : undefined
        }
        loading={isSearchingAccounts}
        allowClear
        className="account-selector"
        value={selectedAccountUid}
      >
        {accountOptions.map((account) => (
          <Option key={account.uid} value={account.uid}>
            {account.accountName}
          </Option>
        ))}
      </Select>
      <Button
        type="primary"
        onClick={handleCopyToAccount}
        disabled={!selectedAccountUid || copyCaseToAccountMutation.isPending}
        loading={copyCaseToAccountMutation.isPending}
      >
        Copy To Account
      </Button>
    </Space>
  )
}

export default CaseCopyActions
