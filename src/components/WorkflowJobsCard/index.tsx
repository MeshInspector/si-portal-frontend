import { useInfiniteQuery } from "@tanstack/react-query"
import type { TableColumnType } from "antd"
import { Button, Empty, Space, Table, Tag, Typography } from "antd"
import type React from "react"
import { useEffect } from "react"

import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { WorkflowJobsApiService } from "../../services"
import type { WorkflowJob, WorkflowJobStatus } from "../../types/workflow-job.ts"
import { formatDateTime } from "../../utils/format-value.util.ts"
import { MOBILE_CARDS_TABLE_CLASS, withMobileLabels } from "../../utils/mobile-table.util.ts"
import DataTableCell from "../DataTableCell"
import "./styles.css"

const { Text } = Typography

const PAGE_SIZE = 20
const REFRESH_MS = 10_000

const TYPE_LABELS: Record<string, string> = {
  segmentation: "Segmentation",
  articulation: "Articulation",
  "cbct-segmentation": "CBCT segmentation",
  "final-position": "Final Position",
  "model-preparation": "Model Preparation",
}

const STATUS_COLORS: Record<WorkflowJobStatus, string> = {
  Created: "default",
  Started: "processing",
  Completed: "success",
  Failed: "error",
}

const isActive = (job: WorkflowJob) => job.status === "Created" || job.status === "Started"

interface WorkflowJobsCardProps {
  caseCode: string
}

const WorkflowJobsCard: React.FC<WorkflowJobsCardProps> = ({ caseCode }) => {
  const { notification } = useNotifications()
  const { user } = useUserPermissions()

  const { data, isLoading, error, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ["workflow-jobs", caseCode],
    queryFn: ({ pageParam }) =>
      WorkflowJobsApiService.getJobs({ caseCode, limit: PAGE_SIZE, cursor: pageParam ?? undefined }),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    enabled: !!caseCode,
    refetchInterval: (query) => (query.state.data?.pages.some((page) => page.jobs.some(isActive)) ? REFRESH_MS : false),
  })

  useEffect(() => {
    if (error) {
      notification.error(error as Error, "Failed to load workflow jobs")
    }
  }, [error, notification])

  const jobs = data?.pages.flatMap((page) => page.jobs) ?? []

  const columns: TableColumnType<WorkflowJob>[] = [
    {
      title: "Type",
      dataIndex: "type",
      key: "type",
      render: (type: string) => TYPE_LABELS[type] ?? type,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status: WorkflowJobStatus, job) => (
        <Space orientation="vertical" size={2}>
          <Tag color={STATUS_COLORS[status]}>{status}</Tag>
          {job.error && <Text type="secondary">{job.error}</Text>}
        </Space>
      ),
    },
    {
      title: "Created at",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (value: string) => formatDateTime(value),
    },
    {
      title: "Started at",
      dataIndex: "startedAt",
      key: "startedAt",
      render: (value: string | null) => formatDateTime(value, "-"),
    },
    {
      title: "Finished at",
      dataIndex: "finishedAt",
      key: "finishedAt",
      render: (value: string | null) => formatDateTime(value, "-"),
    },
    {
      title: "Started by",
      dataIndex: "userId",
      key: "userId",
      render: (userId: string) => (userId === user.userUid ? "You" : <DataTableCell value={userId} truncated />),
    },
  ]

  return (
    <div className="workflow-jobs-panel">
      <div className="workflow-jobs-title">Workflow Jobs</div>
      <Table
        dataSource={jobs}
        columns={withMobileLabels<WorkflowJob>(columns)}
        rowKey="id"
        className={MOBILE_CARDS_TABLE_CLASS}
        loading={isLoading}
        pagination={false}
        scroll={{ x: "max-content" }}
        locale={{ emptyText: <Empty description="No workflow jobs yet" /> }}
      />
      {hasNextPage && (
        <div className="workflow-jobs-more">
          <Button onClick={() => fetchNextPage()} loading={isFetchingNextPage}>
            Load more
          </Button>
        </div>
      )}
    </div>
  )
}

export default WorkflowJobsCard
