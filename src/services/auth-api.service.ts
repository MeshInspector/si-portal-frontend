import { parseError } from "../utils/error.util.ts"
import { createApiClient, resolveApiBaseUrl } from "./api-client.ts"

const apiClient = createApiClient(resolveApiBaseUrl(import.meta.env.VITE_API_URL))

export interface ChangePasswordPayload {
  oldPassword: string
  newPassword: string
}

// biome-ignore lint/complexity/noStaticOnlyClass: unites api methods in one class
export class AuthApiService {
  static async changePassword(payload: ChangePasswordPayload): Promise<void> {
    try {
      await apiClient.post("/v1/auth/change-password", payload)
    } catch (error) {
      throw new Error(parseError(error))
    }
  }
}
