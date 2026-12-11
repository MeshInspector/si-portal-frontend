import type {
  AccountRegions,
  CreateSubAccountRequest,
  SubAccountResponse,
  UpdateAccountRegionsRequest,
} from "../types/account.ts"
import type { ExternalIdpRequest, ExternalIdpResponse } from "../types/external-idp.ts"
import type { InvitationListResponse, InvitationResponse } from "../types/invitation.ts"
import { isNotFoundError, parseError } from "../utils/error.util.ts"
import { createApiClient, resolveApiBaseUrl } from "./api-client.ts"

const apiClient = createApiClient(resolveApiBaseUrl(import.meta.env.VITE_AMS_API_URL))

// biome-ignore lint/complexity/noStaticOnlyClass: unites api methods in one class
export class AmsApiService {
  static async getInvitations(
    cursor?: string,
    email?: string,
    status?: string,
    accountUid?: string,
  ): Promise<InvitationListResponse> {
    try {
      const params: Record<string, string> = {
        limit: "10",
      }
      if (cursor) {
        params.cursor = cursor
      }
      if (email) {
        params.email = email
      }
      if (status) {
        params.status = status
      }
      if (accountUid) {
        params.accountUid = accountUid
      }

      const response = await apiClient.get<InvitationListResponse>("/v1/invitations", {
        params,
      })

      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async sendInvitation(
    email: string,
    shouldResend: boolean = false,
    roleUids: string[] | undefined = undefined,
    accountUid: string | undefined = undefined,
    redirectTo: string | undefined = undefined,
  ): Promise<InvitationResponse> {
    try {
      const body = {
        email,
        shouldResend,
        roleUids,
        accountUid,
        redirectTo,
      }
      const response = await apiClient.post<InvitationResponse>("/v1/invitations", body)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async createSubAccount(request: CreateSubAccountRequest): Promise<SubAccountResponse> {
    try {
      const response = await apiClient.post<SubAccountResponse>("/v1/sub-accounts", request)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getInvitationByUid(uid: string): Promise<InvitationResponse> {
    try {
      const response = await apiClient.get<InvitationResponse>(`/v1/invitations/${uid}`)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async cancelInvitation(uid: string): Promise<InvitationResponse> {
    try {
      const response = await apiClient.post<InvitationResponse>(`/v1/invitations/${uid}/cancel`)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async joinInvitation(uid: string): Promise<InvitationResponse> {
    try {
      const response = await apiClient.post<InvitationResponse>(`/v1/invitations/${uid}/join`)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async deleteInvitation(uid: string): Promise<void> {
    try {
      await apiClient.delete(`/v1/invitations/${uid}`)
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getExternalIdp(accountUid?: string): Promise<ExternalIdpResponse | null> {
    try {
      const params: Record<string, string> = {}
      if (accountUid) params.accountUid = accountUid
      const response = await apiClient.get<ExternalIdpResponse>("/v1/external-idp", { params })
      return response.data
    } catch (error) {
      if (isNotFoundError(error)) {
        return null
      }
      throw new Error(parseError(error))
    }
  }

  static async createExternalIdp(request: ExternalIdpRequest, accountUid?: string): Promise<ExternalIdpResponse> {
    try {
      const params: Record<string, string> = {}
      if (accountUid) params.accountUid = accountUid
      const response = await apiClient.post<ExternalIdpResponse>("/v1/external-idp", request, { params })
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async updateExternalIdp(request: ExternalIdpRequest, accountUid?: string): Promise<ExternalIdpResponse> {
    try {
      const params: Record<string, string> = {}
      if (accountUid) params.accountUid = accountUid
      const response = await apiClient.put<ExternalIdpResponse>("/v1/external-idp", request, { params })
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getAccountKey(accountUid?: string): Promise<string> {
    try {
      const response = await apiClient.get<{ accountKey: string }>(
        accountUid ? `/v1/account-keys/${accountUid}` : "/v1/account-keys",
      )
      return response.data.accountKey
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getAccountRegions(): Promise<AccountRegions> {
    try {
      const response = await apiClient.get<AccountRegions>("/v1/account-regions/current")
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async updateAccountRegions(request: UpdateAccountRegionsRequest): Promise<AccountRegions> {
    try {
      const response = await apiClient.put<AccountRegions>("/v1/account-regions/current", request)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async deleteExternalIdp(accountUid?: string): Promise<void> {
    try {
      const params: Record<string, string> = {}
      if (accountUid) params.accountUid = accountUid
      await apiClient.delete("/v1/external-idp", { params })
    } catch (error) {
      throw new Error(parseError(error))
    }
  }
}
