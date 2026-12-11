import { useQuery } from "@tanstack/react-query"
import { useEffect, useRef, useState } from "react"

import { UmsApiService } from "../services"
import type { Account } from "../types/account.ts"
import { DEBOUNCE_MIN_LENGTH, DEBOUNCE_TYPING_TIMEOUT, DEFAULT_PAGE } from "../types/constants.ts"

const ACCOUNTS_PAGE_SIZE = 500

// Store last search term and results at module level to persist across hook instances
let lastSearchTerm = ""
let lastSuccessfulSearch: { term: string; accounts: Account[] } | null = null

interface UseAccountsParams {
  enabled?: boolean
  restoreSearchOnMount?: boolean
}

export const useAccounts = ({ enabled = true, restoreSearchOnMount = false }: UseAccountsParams = {}) => {
  const [accountSearchTerm, setAccountSearchTerm] = useState<string>(restoreSearchOnMount ? lastSearchTerm : "")
  const [debouncedAccountTerm, setDebouncedAccountTerm] = useState<string>("")
  const hasRestoredRef = useRef(false)

  // Restore search term on mount if needed (only once)
  useEffect(() => {
    if (restoreSearchOnMount && !hasRestoredRef.current && lastSearchTerm) {
      setAccountSearchTerm(lastSearchTerm)
      hasRestoredRef.current = true
    }
  }, [restoreSearchOnMount])

  // Save search term whenever it changes
  useEffect(() => {
    if (accountSearchTerm) {
      lastSearchTerm = accountSearchTerm
    }
  }, [accountSearchTerm])

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedAccountTerm(accountSearchTerm), DEBOUNCE_TYPING_TIMEOUT)
    return () => clearTimeout(timer)
  }, [accountSearchTerm])

  const { data: searchedAccounts, isLoading: isSearchingAccounts } = useQuery({
    queryKey: ["accounts", debouncedAccountTerm, ACCOUNTS_PAGE_SIZE],
    queryFn: () => UmsApiService.getAccounts(DEFAULT_PAGE, ACCOUNTS_PAGE_SIZE, debouncedAccountTerm),
    enabled: debouncedAccountTerm.length >= DEBOUNCE_MIN_LENGTH && enabled,
  })

  useEffect(() => {
    if (searchedAccounts?.items && debouncedAccountTerm.length >= DEBOUNCE_MIN_LENGTH) {
      lastSuccessfulSearch = {
        term: debouncedAccountTerm,
        accounts: searchedAccounts.items,
      }
    }
  }, [searchedAccounts, debouncedAccountTerm])

  const accounts: Account[] =
    debouncedAccountTerm.length >= DEBOUNCE_MIN_LENGTH
      ? (searchedAccounts?.items ?? [])
      : (lastSuccessfulSearch?.accounts ?? [])

  return {
    accounts,
    isLoading: isSearchingAccounts,
    accountSearchTerm,
    setAccountSearchTerm,
    debouncedAccountTerm,
  }
}
