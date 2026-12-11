import type { WorkflowJobPage, WorkflowJobsQueryParams } from "../types/workflow-job.ts"
import { parseError } from "../utils/error.util.ts"
import { createApiClient, resolveApiBaseUrl } from "./api-client.ts"

const apiClient = createApiClient(resolveApiBaseUrl(import.meta.env.VITE_WORKFLOW_JOBS_API_URL))

// biome-ignore lint/complexity/noStaticOnlyClass: unites api methods in one class
export class WorkflowJobsApiService {
  static async getJobs(params: WorkflowJobsQueryParams): Promise<WorkflowJobPage> {
    try {
      const response = await apiClient.get<WorkflowJobPage>("/v1/workflow-jobs", { params })
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }
}
