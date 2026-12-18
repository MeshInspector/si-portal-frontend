import { Card, Tabs } from "antd"
import type React from "react"

import CommentsCard from "../CommentsCard"
import FileListCard from "../FileListCard"
import HistoryCard from "../HistoryCard"
import WorkflowJobsCard from "../WorkflowJobsCard"
import "./styles.css"

interface DetailsPanelProps {
  caseCode: string
  withComments?: boolean
  activeKey?: string
  onTabChange?: (key: string) => void
}

const DetailsPanel: React.FC<DetailsPanelProps> = ({ caseCode, withComments = false, activeKey, onTabChange }) => {
  return (
    <Card
      classNames={{
        root: "details-panel page-card",
        body: "page-card-body",
      }}
    >
      <Tabs
        className="details-tabs"
        defaultActiveKey={withComments ? "comments" : "files"}
        activeKey={activeKey}
        onChange={onTabChange}
        items={[
          ...(withComments
            ? [{ key: "comments", label: "Comments", children: <CommentsCard key={caseCode} caseCode={caseCode} /> }]
            : []),
          {
            key: "files",
            label: "Files",
            children: <FileListCard caseCode={caseCode} />,
          },
          {
            key: "history",
            label: "History",
            children: <HistoryCard caseCode={caseCode} />,
          },
          {
            key: "ai-jobs",
            label: "Workflow Jobs",
            destroyOnHidden: true,
            children: <WorkflowJobsCard caseCode={caseCode} />,
          },
        ]}
      />
    </Card>
  )
}

export default DetailsPanel
