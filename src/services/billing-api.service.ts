import type {
  BalanceAdjustmentRequest,
  BalanceAdjustmentResponse,
  BalanceHistoryListResponse,
  BillingProfile,
  ClientsSpendSummary,
  ClientTransactionListResponse,
  ClientTransactionType,
  OperationPriceListResponse,
} from "../types/billing.ts"
import { isNotFoundError, parseError } from "../utils/error.util.ts"
import { createApiClient, resolveApiBaseUrl } from "./api-client.ts"

interface CheckoutResponse {
  checkoutUrl: string
}

interface BillingPortalLinkResponse {
  portalUrl: string
}

interface BalanceHistoryQueryParams {
  accountUid?: string
  page?: number
  size?: number
  sort?: string
}

interface ClientTransactionsQueryParams {
  accountUid?: string
  transactionType?: ClientTransactionType
  page?: number
  size?: number
  sort?: string
}

const apiClient = createApiClient(resolveApiBaseUrl(import.meta.env.VITE_CMS_API_URL))

// biome-ignore lint/complexity/noStaticOnlyClass: unites api methods in one class
export class BillingApiService {
  static async checkoutPlan(planCode: string): Promise<string> {
    try {
      const response = await apiClient.get<CheckoutResponse>("/v1/billing/checkout/plan", {
        params: { planCode },
      })
      return response.data.checkoutUrl
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async cancelPlan(): Promise<BillingProfile> {
    try {
      const response = await apiClient.delete<BillingProfile>("/v1/billing/checkout/plan")
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getBillingPortalLink(): Promise<string> {
    try {
      const response = await apiClient.get<BillingPortalLinkResponse>("/v1/billing/portal/current")
      return response.data.portalUrl
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async checkoutTopUp(chargeCode: string): Promise<string> {
    try {
      const response = await apiClient.get<CheckoutResponse>("/v1/billing/checkout/topup", {
        params: { chargeCode },
      })
      return response.data.checkoutUrl
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getCurrentProfile(): Promise<BillingProfile | null> {
    try {
      const response = await apiClient.get<BillingProfile>("/v1/billing/profile/current")
      return response.data
    } catch (error) {
      if (isNotFoundError(error)) {
        return null
      }
      throw new Error(parseError(error))
    }
  }

  static async getProfile(accountUid: string): Promise<BillingProfile | null> {
    try {
      const response = await apiClient.get<BillingProfile>(`/v1/billing/profile/${accountUid}`)
      return response.data
    } catch (error) {
      if (isNotFoundError(error)) {
        return null
      }
      throw new Error(parseError(error))
    }
  }

  static async getCurrentOperationPrices(): Promise<OperationPriceListResponse> {
    try {
      const response = await apiClient.get<OperationPriceListResponse>("/v1/billing/operation-prices/current")
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async adjustBalance(request: BalanceAdjustmentRequest): Promise<BalanceAdjustmentResponse> {
    try {
      const response = await apiClient.post<BalanceAdjustmentResponse>("/v1/billing/balance/adjustments", request)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getUsageBySourceRef(sourceReference: string): Promise<BalanceHistoryListResponse> {
    try {
      const response = await apiClient.get<BalanceHistoryListResponse>("/v1/billing/usage/", {
        params: { sourceReference },
      })
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getBalanceHistory(params: BalanceHistoryQueryParams = {}): Promise<BalanceHistoryListResponse> {
    try {
      const { accountUid, page = 1, size = 10, sort } = params

      const queryParams: Record<string, string | number> = {
        page: page - 1,
        size,
      }

      if (sort) queryParams.sort = sort

      const url = accountUid ? `/v1/billing/usage/${accountUid}` : "/v1/billing/usage/account/current"
      const response = await apiClient.get<BalanceHistoryListResponse>(url, {
        params: queryParams,
      })
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getClientsSpendSummary(): Promise<ClientsSpendSummary> {
    try {
      const response = await apiClient.get<ClientsSpendSummary>("/v1/billing/clients/summary")
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getClientTransactions(
    params: ClientTransactionsQueryParams = {},
  ): Promise<ClientTransactionListResponse> {
    try {
      const { accountUid, transactionType, page = 1, size = 10, sort } = params

      const queryParams: Record<string, string | number> = {
        page: page - 1,
        size,
      }

      if (accountUid) queryParams.accountUid = accountUid
      if (transactionType) queryParams.transactionType = transactionType
      if (sort) queryParams.sort = sort

      const response = await apiClient.get<ClientTransactionListResponse>("/v1/billing/clients/transactions", {
        params: queryParams,
      })
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }
}
