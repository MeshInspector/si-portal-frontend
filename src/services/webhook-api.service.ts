import type {
  WebhookConfiguration,
  WebhookConfigurationListResponse,
  WebhookConfigurationSummary,
  WebhookEventTypesResponse,
} from "../types/webhook-configuration.ts"
import { parseError } from "../utils/error.util.ts"
import { createApiClient, resolveApiBaseUrl } from "./api-client.ts"

const apiClient = createApiClient(resolveApiBaseUrl(import.meta.env.VITE_WEBHOOK_API_URL))

// biome-ignore lint/complexity/noStaticOnlyClass: unites api methods in one class
export class WebhookApiService {
  static async getWebhookEventTypes(): Promise<string[]> {
    try {
      const response = await apiClient.get<WebhookEventTypesResponse>("/v1/webhook-configurations/event-types")
      return response.data.items
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getWebhookConfigurations(): Promise<WebhookConfigurationSummary[]> {
    try {
      const response = await apiClient.get<WebhookConfigurationListResponse>("/v1/webhook-configurations")
      return response.data.items
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getWebhookConfiguration(eventType: string): Promise<WebhookConfiguration> {
    try {
      const response = await apiClient.get<WebhookConfiguration>(`/v1/webhook-configurations/${eventType}`)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async saveWebhookConfiguration(eventType: string, url: string): Promise<WebhookConfiguration> {
    try {
      const response = await apiClient.put<WebhookConfiguration>(`/v1/webhook-configurations/${eventType}`, { url })
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async deleteWebhookConfiguration(eventType: string): Promise<void> {
    try {
      await apiClient.delete(`/v1/webhook-configurations/${eventType}`)
    } catch (error) {
      throw new Error(parseError(error))
    }
  }
}
