import { cognitoUserPoolsTokenProvider } from "aws-amplify/auth/cognito"
import axios from "axios"

import { isKeycloak } from "../auth/provider.ts"
import { getFreshAccessToken } from "../auth/user-manager.ts"

import { getSessionStatus } from "../utils/session.util.ts"

const DEFAULT_API_URL = import.meta.env.VITE_API_URL
const TOKEN_REFRESH_SKEW_SECONDS = 30

export const resolveApiBaseUrl = (customBaseUrl?: string) => customBaseUrl || DEFAULT_API_URL

export const createApiClient = (baseURL: string) => {
  const apiClient = axios.create({
    baseURL,
    timeout: 10000,
  })

  apiClient.interceptors.request.use(async (config) => {
    if (getSessionStatus() === "expired") {
      return Promise.reject(new axios.Cancel("Session expired"))
    }

    const token = isKeycloak
      ? await getFreshAccessToken(TOKEN_REFRESH_SKEW_SECONDS)
      : await (async () => {
          let tokens = await cognitoUserPoolsTokenProvider.getTokens()
          const now = Math.floor(Date.now() / 1000)
          const exp = tokens?.accessToken?.payload?.exp
          const isTokenExpired = !exp || exp < now + TOKEN_REFRESH_SKEW_SECONDS

          if (isTokenExpired) {
            tokens = await cognitoUserPoolsTokenProvider.getTokens({ forceRefresh: true })
          }

          return tokens?.accessToken?.toString()
        })()
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }
    if (config.method?.toUpperCase() !== "GET") {
      if (!config.headers?.["Content-Type"]) {
        config.headers["Content-Type"] = "application/json"
      }
    }

    return config
  })

  return apiClient
}
