import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect } from "react"

import { WebhookApiService } from "../services"
import type { WebhookConfiguration, WebhookTestResult } from "../types/webhook-configuration.ts"
import { useNotifications } from "./use-notifications.hook.ts"

const WEBHOOK_CONFIGURATIONS_KEY = ["webhook-configurations"]

export const useWebhookConfigurations = () => {
  const { notification } = useNotifications()
  const queryClient = useQueryClient()

  const {
    data: webhookConfigurations = [],
    isLoading,
    isFetching,
    error,
  } = useQuery({
    queryKey: WEBHOOK_CONFIGURATIONS_KEY,
    queryFn: () => WebhookApiService.getWebhookConfigurations(),
  })

  const { data: eventTypes = [], error: eventTypesError } = useQuery({
    queryKey: ["webhook-event-types"],
    queryFn: () => WebhookApiService.getWebhookEventTypes(),
    staleTime: Number.POSITIVE_INFINITY,
  })

  const saveWebhookMutation = useMutation<WebhookConfiguration, Error, { eventType: string; url: string }>({
    mutationFn: ({ eventType, url }) => WebhookApiService.saveWebhookConfiguration(eventType, url),
    onSuccess: () => {
      notification.success("Webhook saved")
      queryClient.refetchQueries({ queryKey: WEBHOOK_CONFIGURATIONS_KEY })
    },
    onError: (error) => {
      notification.error(error, "Failed to save webhook")
    },
  })

  const deleteWebhookMutation = useMutation({
    mutationFn: (eventType: string) => WebhookApiService.deleteWebhookConfiguration(eventType),
    onSuccess: () => {
      notification.success("Webhook deleted")
      queryClient.refetchQueries({ queryKey: WEBHOOK_CONFIGURATIONS_KEY })
    },
    onError: (error) => {
      notification.error(error, "Failed to delete webhook")
    },
  })

  const revealWebhookTokenMutation = useMutation<WebhookConfiguration, Error, string>({
    mutationFn: (eventType: string) => WebhookApiService.getWebhookConfiguration(eventType),
    onError: (error) => {
      notification.error(error, "Failed to reveal webhook token")
    },
  })

  const testWebhookMutation = useMutation<WebhookTestResult, Error, string>({
    mutationFn: (eventType: string) => WebhookApiService.testWebhookConfiguration(eventType),
    onSuccess: (result) => {
      const delivered = result.status === "DELIVERED"
      const title = `Test event ${result.status.toLowerCase()}`
      const noResponse = delivered ? null : "No HTTP response"
      const details = [
        result.httpStatus ? `HTTP ${result.httpStatus}` : noResponse,
        result.error,
        `${result.durationMs} ms`,
      ]
        .filter(Boolean)
        .join(", ")

      if (delivered) {
        notification.success(title, details)
      } else {
        notification.error(new Error(details), title)
      }
    },
    onError: (error) => {
      notification.error(error, "Failed to send test event")
    },
  })

  useEffect(() => {
    if (error) {
      notification.error(error, "Failed to load webhooks")
    }
  }, [error, notification])

  useEffect(() => {
    if (eventTypesError) {
      notification.error(eventTypesError, "Failed to load webhook event types")
    }
  }, [eventTypesError, notification])

  return {
    webhookConfigurations,
    eventTypes,
    isLoading,
    isFetching,
    saveWebhookMutation,
    deleteWebhookMutation,
    revealWebhookTokenMutation,
    testWebhookMutation,
  }
}
