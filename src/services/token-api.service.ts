import type { ApiKey, ApiKeyListResponse, ApiKeySummary } from "../types/api-key.ts"
import { parseError } from "../utils/error.util.ts"
import { createApiClient, resolveApiBaseUrl } from "./api-client.ts"

const apiClient = createApiClient(resolveApiBaseUrl(import.meta.env.VITE_TOKEN_API_URL))

// biome-ignore lint/complexity/noStaticOnlyClass: unites api methods in one class
export class TokenApiService {
  static async getCurrentAccountApiKeys(): Promise<ApiKeySummary[]> {
    try {
      const response = await apiClient.get<ApiKeyListResponse>("/v1/api-keys/by-account/current")
      return response.data.items
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async createApiKey(): Promise<ApiKey> {
    try {
      const response = await apiClient.post<ApiKey>("/v1/api-keys", {})
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async revealApiKey(apiKeyId: string): Promise<ApiKey> {
    try {
      const response = await apiClient.get<ApiKey>(`/v1/api-keys/by-id/${apiKeyId}`)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async deleteApiKey(apiKeyId: string): Promise<void> {
    try {
      await apiClient.delete(`/v1/api-keys/by-id/${apiKeyId}`)
    } catch (error) {
      throw new Error(parseError(error))
    }
  }
}
