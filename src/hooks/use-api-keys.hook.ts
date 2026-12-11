import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect } from "react"

import { TokenApiService } from "../services"
import type { ApiKey } from "../types/api-key.ts"
import { useNotifications } from "./use-notifications.hook.ts"

export const useApiKeys = () => {
  const { notification } = useNotifications()
  const queryClient = useQueryClient()

  const {
    data: apiKeys = [],
    isLoading,
    isFetching,
    error,
  } = useQuery({
    queryKey: ["api-keys"],
    queryFn: () => TokenApiService.getCurrentAccountApiKeys(),
  })

  const createApiKeyMutation = useMutation({
    mutationFn: () => TokenApiService.createApiKey(),
    onSuccess: () => {
      notification.success("API key created")
      queryClient.refetchQueries({ queryKey: ["api-keys"] })
    },
    onError: (error) => {
      notification.error(error, "Failed to create API key")
    },
  })

  const deleteApiKeyMutation = useMutation({
    mutationFn: (apiKeyId: string) => TokenApiService.deleteApiKey(apiKeyId),
    onSuccess: () => {
      notification.success("API key deleted")
      queryClient.refetchQueries({ queryKey: ["api-keys"] })
    },
    onError: (error) => {
      notification.error(error, "Failed to delete API key")
    },
  })

  const revealApiKeyMutation = useMutation<ApiKey, Error, string>({
    mutationFn: (apiKeyId: string) => TokenApiService.revealApiKey(apiKeyId),
    onError: (error) => {
      notification.error(error, "Failed to reveal API key")
    },
  })

  useEffect(() => {
    if (error) {
      notification.error(error, "Failed to load API keys")
    }
  }, [error, notification])

  return {
    apiKeys,
    isLoading,
    isFetching,
    createApiKeyMutation,
    deleteApiKeyMutation,
    revealApiKeyMutation,
  }
}
