import axios from "axios"

import type {
  AppVersion,
  Configuration,
  ConfigurationListResponse,
  ConfigurationType,
  CopyConfigurationRequest,
  CreateConfigurationRequest,
  InitiateUploadResponse,
} from "../types/configuration.ts"
import { parseError } from "../utils/error.util.ts"
import { createApiClient, resolveApiBaseUrl } from "./api-client.ts"

const apiClient = createApiClient(resolveApiBaseUrl(import.meta.env.VITE_API_URL))

export type { ConfigurationType }

export interface ConfigurationsQueryParams {
  type?: ConfigurationType
  accountUid?: string
  userUid?: string
  page?: number
  size?: number
  searchTerm?: string
  sort?: string
  versionMin?: string
  versionMax?: string
}

// biome-ignore lint/complexity/noStaticOnlyClass: unites api methods in one class
export class ConfigurationsApiService {
  static async getConfigurations(params: ConfigurationsQueryParams = {}): Promise<ConfigurationListResponse> {
    try {
      const { type, accountUid, userUid, page = 1, size = 10, searchTerm, sort, versionMin, versionMax } = params
      const queryParams: Record<string, string | number> = { page: page - 1, size }
      if (type) queryParams.type = type
      if (accountUid) queryParams.accountUid = accountUid
      if (userUid) queryParams.userUid = userUid
      if (searchTerm) queryParams.searchTerm = searchTerm
      if (sort) queryParams.sort = sort
      if (versionMin) queryParams.versionMin = versionMin
      if (versionMax) queryParams.versionMax = versionMax
      const response = await apiClient.get<ConfigurationListResponse>("/v1/configurations", {
        params: queryParams,
      })
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getAppVersions(): Promise<AppVersion[]> {
    try {
      const response = await apiClient.get<AppVersion[]>("/v1/apps")
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getConfiguration(uid: string): Promise<Configuration> {
    try {
      const response = await apiClient.get<Configuration>(`/v1/configurations/${uid}`)
      return response.data
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) throw error
      throw new Error(parseError(error))
    }
  }

  static async deleteConfiguration(uid: string): Promise<void> {
    try {
      await apiClient.delete(`/v1/configurations/${uid}`)
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async copyConfiguration(uid: string, request: CopyConfigurationRequest): Promise<Configuration> {
    try {
      const response = await apiClient.post<Configuration>(`/v1/configurations/${uid}/copy`, request)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async initiateCreateUpload(request: CreateConfigurationRequest): Promise<InitiateUploadResponse> {
    try {
      const response = await apiClient.post<InitiateUploadResponse>(
        "/v1/configurations/uploads/presigned-urls",
        request,
      )
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async completeCreateUpload(uploadToken: string): Promise<Configuration> {
    try {
      const response = await apiClient.post<Configuration>("/v1/configurations/uploads/complete", {
        uploadToken,
      })
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async initiateUpdateUpload(uid: string, mimeType: string): Promise<InitiateUploadResponse> {
    try {
      const response = await apiClient.post<InitiateUploadResponse>(
        `/v1/configurations/${uid}/uploads/presigned-urls`,
        { mimeType },
      )
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async completeUpdateUpload(uid: string, uploadToken: string): Promise<Configuration> {
    try {
      const response = await apiClient.post<Configuration>(`/v1/configurations/${uid}/uploads/complete`, {
        uploadToken,
      })
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async createConfiguration(request: CreateConfigurationRequest, file: File): Promise<Configuration> {
    const { uploadToken, presignedUrl } = await ConfigurationsApiService.initiateCreateUpload(request)
    try {
      await ConfigurationsApiService.putFileToPresignedUrl(presignedUrl, file, request.mimeType)
    } catch (error) {
      throw new Error(
        `File upload failed — configuration was not created. The upload token will be cleaned up automatically. (${parseError(error)})`,
      )
    }
    return ConfigurationsApiService.completeCreateUpload(uploadToken)
  }

  static async updateConfiguration(uid: string, file: File, mimeType: string): Promise<Configuration> {
    const { uploadToken, presignedUrl } = await ConfigurationsApiService.initiateUpdateUpload(uid, mimeType)
    try {
      await ConfigurationsApiService.putFileToPresignedUrl(presignedUrl, file, mimeType)
    } catch (error) {
      throw new Error(
        `File upload failed — configuration was not updated. The upload token will be cleaned up automatically. (${parseError(error)})`,
      )
    }
    return ConfigurationsApiService.completeUpdateUpload(uid, uploadToken)
  }

  private static async putFileToPresignedUrl(url: string, file: File, mimeType: string): Promise<void> {
    const response = await fetch(url, {
      method: "PUT",
      headers: { "Content-Type": mimeType },
      body: file,
    })
    if (!response.ok) {
      throw new Error(`S3 PUT ${response.status} ${response.statusText}`)
    }
  }
}
