import axios from "axios"
import type { ConfigurationType } from "../types/configuration.ts"
import type {
  ConfigurationSet,
  ConfigurationSetListResponse,
  CreateConfigurationSetRequest,
  UpdateConfigurationSetRequest,
} from "../types/configuration-set.ts"
import { parseError } from "../utils/error.util.ts"
import { createApiClient, resolveApiBaseUrl } from "./api-client.ts"

const apiClient = createApiClient(resolveApiBaseUrl(import.meta.env.VITE_API_URL))

export interface ConfigurationSetsQueryParams {
  type?: ConfigurationType
  accountUid?: string
  userUid?: string
  versionMin?: string
  versionMax?: string
  page?: number
  size?: number
  searchTerm?: string
  sort?: string
}

// biome-ignore lint/complexity/noStaticOnlyClass: unites api methods in one class
export class ConfigurationSetsApiService {
  static async getConfigurationSets(params: ConfigurationSetsQueryParams = {}): Promise<ConfigurationSetListResponse> {
    try {
      const { type, accountUid, userUid, versionMin, versionMax, page = 1, size = 10, searchTerm, sort } = params
      const queryParams: Record<string, string | number> = { page: page - 1, size }
      if (type) queryParams.type = type
      if (accountUid) queryParams.accountUid = accountUid
      if (userUid) queryParams.userUid = userUid
      if (versionMin) queryParams.versionMin = versionMin
      if (versionMax) queryParams.versionMax = versionMax
      if (searchTerm) queryParams.searchTerm = searchTerm
      if (sort) queryParams.sort = sort
      const response = await apiClient.get<ConfigurationSetListResponse>("/v1/configuration-sets", {
        params: queryParams,
      })
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getConfigurationSet(uid: string): Promise<ConfigurationSet> {
    try {
      const response = await apiClient.get<ConfigurationSet>(`/v1/configuration-sets/${uid}`)
      return response.data
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) throw error
      throw new Error(parseError(error))
    }
  }

  static async createConfigurationSet(request: CreateConfigurationSetRequest): Promise<ConfigurationSet> {
    try {
      const response = await apiClient.post<ConfigurationSet>("/v1/configuration-sets", request)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async updateConfigurationSet(uid: string, request: UpdateConfigurationSetRequest): Promise<ConfigurationSet> {
    try {
      const response = await apiClient.patch<ConfigurationSet>(`/v1/configuration-sets/${uid}`, request)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async deleteConfigurationSet(uid: string): Promise<void> {
    try {
      await apiClient.delete(`/v1/configuration-sets/${uid}`)
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async deleteConfigurationSetMembers(uid: string, configName: string): Promise<void> {
    try {
      await apiClient.delete(`/v1/configuration-sets/${uid}/configurations`, { params: { configName } })
    } catch (error) {
      throw new Error(parseError(error))
    }
  }
}
