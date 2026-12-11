export type WorkflowJobStatus = "Created" | "Started" | "Completed" | "Failed"

export interface WorkflowJob {
  id: string
  status: WorkflowJobStatus
  type: string
  userId: string
  error: string | null
  createdAt: string
  startedAt: string | null
  finishedAt: string | null
}

export interface WorkflowJobPage {
  jobs: WorkflowJob[]
  nextCursor: string | null
}

export interface WorkflowJobsQueryParams {
  caseCode?: string
  limit?: number
  cursor?: string
}
