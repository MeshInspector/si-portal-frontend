import { PlusOutlined, QuestionCircleOutlined, TeamOutlined } from "@ant-design/icons"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Button, Spin, Tag, Tooltip, Typography } from "antd"
import type React from "react"
import { useState } from "react"

import "./styles.css"
import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { CmsApiService } from "../../services"
import { PERMISSION_CODES } from "../../types/auth.ts"
import type { CaseAccessRequest, CaseAccessSubject } from "../../types/case.ts"
import { formatFullName } from "../../utils/format-value.util.ts"
import AssignAccessModal from "../AssignAccessModal"

const { Text } = Typography

interface CaseAssignedAccessProps {
  caseCode: string
  doctorField: React.ReactNode
  accountUid?: string | null
  createdByUid?: string | null
}

const subjectKey = (subject: CaseAccessSubject): string =>
  subject.type === "GROUP" ? `group:${subject.groupUid}` : `user:${subject.userUid}`

const subjectLabel = (subject: CaseAccessSubject): string =>
  subject.type === "GROUP"
    ? (subject.groupName ?? subject.groupUid)
    : formatFullName(subject.firstName, subject.lastName) || subject.email || subject.userUid

const CaseAssignedAccess: React.FC<CaseAssignedAccessProps> = ({ caseCode, doctorField, accountUid, createdByUid }) => {
  const { user, hasPermission } = useUserPermissions()
  const { notification } = useNotifications()
  const queryClient = useQueryClient()
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false)

  const canManage =
    hasPermission(PERMISSION_CODES.VIEW_ALL_ACCOUNT_CASES) ||
    hasPermission(PERMISSION_CODES.ROOT_ADMIN) ||
    (!!createdByUid && createdByUid === user.userUid)

  const { data: accessSubjects = [], isLoading } = useQuery<CaseAccessSubject[]>({
    queryKey: ["case-access", caseCode],
    queryFn: () => CmsApiService.getCaseAccess(caseCode),
    enabled: !!caseCode,
  })

  const invalidateAccess = () => queryClient.invalidateQueries({ queryKey: ["case-access", caseCode] })

  const assignMutation = useMutation({
    mutationFn: (request: CaseAccessRequest) => CmsApiService.assignCaseAccess(caseCode, request),
    onSuccess: () => {
      notification.success("Assigned successfully")
      invalidateAccess()
      setIsAssignModalOpen(false)
    },
    onError: (error) => {
      notification.error(error, "Failed to assign")
    },
  })

  const revokeMutation = useMutation({
    mutationFn: (request: CaseAccessRequest) => CmsApiService.revokeCaseAccess(caseCode, request),
    onSuccess: () => {
      notification.success("Unassigned successfully")
      invalidateAccess()
    },
    onError: (error) => {
      notification.error(error, "Failed to unassign")
    },
  })

  if (isLoading) {
    return <Spin size="small" />
  }

  const visibleSubjects = canManage
    ? accessSubjects
    : accessSubjects.filter((subject) => subject.type === "GROUP" || subject.userUid === user.userUid)
  const hasAssigned = visibleSubjects.length > 0

  const assignControls = canManage && (
    <span className="case-assigned-users-actions">
      <Button
        type="dashed"
        size="small"
        icon={<PlusOutlined />}
        onClick={() => setIsAssignModalOpen(true)}
        loading={assignMutation.isPending}
      >
        Assign
      </Button>
      <Tooltip title="Only assigned doctors and groups can view this case. Users with full account access are not affected.">
        <Text type="secondary">
          <QuestionCircleOutlined className="case-assigned-users-hint" />
        </Text>
      </Tooltip>
      <AssignAccessModal
        open={isAssignModalOpen}
        onCancel={() => setIsAssignModalOpen(false)}
        onAssignUser={(userUid) => assignMutation.mutate({ userUid })}
        onAssignGroup={(groupUid) => assignMutation.mutate({ groupUids: [groupUid] })}
        isLoading={assignMutation.isPending}
        excludeUserUids={accessSubjects.flatMap((subject) => (subject.type === "USER" ? [subject.userUid] : []))}
        excludeGroupUids={accessSubjects.flatMap((subject) => (subject.type === "GROUP" ? [subject.groupUid] : []))}
        accountUid={accountUid}
      />
    </span>
  )

  if (!hasAssigned) {
    return (
      <div className="case-assigned-users">
        {doctorField}
        {assignControls}
      </div>
    )
  }

  return (
    <div className="case-assigned-users">
      <div className="case-assigned-users-tags">
        {visibleSubjects.map((subject) => (
          <Tag
            key={subjectKey(subject)}
            color={subject.type === "GROUP" ? "green" : "blue"}
            icon={subject.type === "GROUP" ? <TeamOutlined /> : undefined}
            closable={canManage && !(subject.type === "USER" && subject.userUid === user.userUid)}
            onClose={(event) => {
              event.preventDefault()
              revokeMutation.mutate(
                subject.type === "GROUP" ? { groupUids: [subject.groupUid] } : { userUid: subject.userUid },
              )
            }}
          >
            {subjectLabel(subject)}
          </Tag>
        ))}
      </div>
      {assignControls}
    </div>
  )
}

export default CaseAssignedAccess
