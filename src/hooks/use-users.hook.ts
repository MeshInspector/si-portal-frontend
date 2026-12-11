import { useQuery } from "@tanstack/react-query"
import { useEffect, useState } from "react"

import { UmsApiService } from "../services"
import { DEBOUNCE_MIN_LENGTH, DEBOUNCE_TYPING_TIMEOUT, DEFAULT_PAGE } from "../types/constants.ts"
import type { User } from "../types/user.ts"

const USERS_SEARCH_PAGE_SIZE = 100

interface UseUsersParams {
  enabled?: boolean
  searchAllUsers?: boolean
}

export const useUsers = ({ enabled = true, searchAllUsers = false }: UseUsersParams = {}) => {
  const [userSearchTerm, setUserSearchTerm] = useState("")
  const [debouncedUserTerm, setDebouncedUserTerm] = useState("")

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedUserTerm(userSearchTerm), DEBOUNCE_TYPING_TIMEOUT)
    return () => clearTimeout(timer)
  }, [userSearchTerm])

  const { data: searchedUsers, isLoading: isSearchingUsers } = useQuery({
    queryKey: ["users-search", debouncedUserTerm, USERS_SEARCH_PAGE_SIZE, searchAllUsers],
    queryFn: () =>
      searchAllUsers
        ? UmsApiService.getAllUsers(DEFAULT_PAGE, USERS_SEARCH_PAGE_SIZE, debouncedUserTerm || undefined)
        : UmsApiService.getCurrentAccountUsers(DEFAULT_PAGE, USERS_SEARCH_PAGE_SIZE, debouncedUserTerm || undefined),
    enabled: debouncedUserTerm.length >= DEBOUNCE_MIN_LENGTH && enabled,
  })

  const users: User[] = debouncedUserTerm.length >= DEBOUNCE_MIN_LENGTH ? (searchedUsers?.items ?? []) : []

  return {
    users,
    isLoading: isSearchingUsers,
    userSearchTerm,
    setUserSearchTerm,
    debouncedUserTerm,
  }
}
