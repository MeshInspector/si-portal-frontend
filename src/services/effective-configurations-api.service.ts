import type { EffectiveConfiguration, EffectiveConfigurationListResponse } from "../types/effective-configuration.ts"
import { isNotFoundError, parseError } from "../utils/error.util.ts"
import { createApiClient, resolveApiBaseUrl } from "./api-client.ts"

const apiClient = createApiClient(resolveApiBaseUrl(import.meta.env.VITE_API_URL))

export interface EffectiveConfigurationsQueryParams {
  appName?: string
  configName?: string
  strategy?: string
  targetAccountUid?: string
  targetUserUid?: string
  sourceUid?: string
  requestedMaxVersionMin?: string
  requestedMaxVersionMax?: string
  searchTerm?: string
  page?: number
  size?: number
  sort?: string
}

// biome-ignore lint/complexity/noStaticOnlyClass: unites api methods in one class
export class EffectiveConfigurationsApiService {
  static async list(params: EffectiveConfigurationsQueryParams = {}): Promise<EffectiveConfigurationListResponse> {
    try {
      const {
        appName,
        configName,
        strategy,
        targetAccountUid,
        targetUserUid,
        sourceUid,
        requestedMaxVersionMin,
        requestedMaxVersionMax,
        searchTerm,
        page = 1,
        size = 10,
        sort,
      } = params
      const queryParams: Record<string, string | number> = { page: page - 1, size }
      if (appName) queryParams.appName = appName
      if (configName) queryParams.configName = configName
      if (strategy) queryParams.strategy = strategy
      if (targetAccountUid) queryParams.targetAccountUid = targetAccountUid
      if (targetUserUid) queryParams.targetUserUid = targetUserUid
      if (sourceUid) queryParams.sourceUid = sourceUid
      if (requestedMaxVersionMin) queryParams.requestedMaxVersionMin = requestedMaxVersionMin
      if (requestedMaxVersionMax) queryParams.requestedMaxVersionMax = requestedMaxVersionMax
      if (searchTerm) queryParams.searchTerm = searchTerm
      if (sort) queryParams.sort = sort
      const response = await apiClient.get<EffectiveConfigurationListResponse>("/v1/configurations/effective", {
        params: queryParams,
      })
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getByUid(uid: string): Promise<EffectiveConfiguration> {
    try {
      const response = await apiClient.get<EffectiveConfiguration>(`/v1/configurations/effective/by-uid/${uid}`)
      return response.data
    } catch (error) {
      if (isNotFoundError(error)) throw error
      throw new Error(parseError(error))
    }
  }

  static async deleteByUid(uid: string): Promise<void> {
    try {
      await apiClient.delete(`/v1/configurations/effective/by-uid/${uid}`)
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getByName(params: {
    appName: string
    configName: string
    maxVersion: string
    userUid?: string
  }): Promise<EffectiveConfiguration> {
    try {
      const { appName, configName, maxVersion, userUid } = params
      const queryParams: Record<string, string> = { maxVersion }
      if (userUid) queryParams.userUid = userUid
      const response = await apiClient.get<EffectiveConfiguration>(
        `/v1/configurations/effective/${encodeURIComponent(appName)}/${encodeURIComponent(configName)}`,
        { params: queryParams },
      )
      return response.data
    } catch (error) {
      if (isNotFoundError(error)) throw error
      throw new Error(parseError(error))
    }
  }
}
