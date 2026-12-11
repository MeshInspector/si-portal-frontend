import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, useMatchRoute, useNavigate, useParams } from "@tanstack/react-router"
import { App as AntApp, Badge, Button, Card, Col, Drawer, Grid, Row, Space, Table, Tag, Typography } from "antd"
import cn from "classnames"
import type React from "react"
import { useEffect, useState } from "react"

import "./styles.css"
import { BranchesOutlined, EditOutlined, FileOutlined, HistoryOutlined, MessageOutlined } from "@ant-design/icons"
import CaseActions from "../../components/CaseActions"
import CaseAssignedAccess from "../../components/CaseAssignedAccess"
import CaseClientViewer from "../../components/CaseClientViewer"
import CaseCopyActions from "../../components/CaseCopyActions"
import CaseDoctorField from "../../components/CaseDoctorField"
import CaseEmbeddedViewer from "../../components/CaseEmbeddedViewer"
import CaseHeaderActions from "../../components/CaseHeaderActions"
import CaseRegionField from "../../components/CaseRegionField"
import CaseSkeleton from "../../components/CaseSkeleton"
import CaseStatusTag from "../../components/CaseStatusTag"
import CaseTypeTag from "../../components/CaseTypeTag"
import CommentsCard from "../../components/CommentsCard"
import Copyable from "../../components/Copyable"
import CustomStatusModal from "../../components/CustomStatusModal"
import DetailsPanel from "../../components/DetailsPanel"
import EditableField from "../../components/EditableField"
import RequirePermission from "../../components/RequirePermission"
import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { AmsApiService, BillingApiService, CmsApiService } from "../../services"
import { PERMISSION_CODES } from "../../types/auth.ts"
import type { BalanceHistoryListResponse } from "../../types/billing.ts"
import type { Case, CaseLink, CaseLockState, UpdateCaseRequest } from "../../types/case.ts"
import { getRefinedCaseLink, getRefinementLinks, isRefinementCase } from "../../utils/case-link.util.ts"
import { getCaseStatusColor, getCaseStatusLabel } from "../../utils/case-status.util.ts"
import { formatCaseType } from "../../utils/case-type.util.ts"
import { formatDateTime, formatFullName, formatValue } from "../../utils/format-value.util.ts"

type CaseColumn = {
  key: string
  field: string
  value?: string | null
  copyable: boolean
  copyableValueOverride?: string
  status?: boolean
}

const { Text, Title } = Typography

const TOUCH_COPYABLE_FIELDS = ["Name", "Patient", "External ID", "Description", "Account Name", "Account UID"]

const getCaseRowClassName = ({ key, field }: CaseColumn) =>
  cn(`case-field-${key}`, { "copy-on-touch": TOUCH_COPYABLE_FIELDS.includes(field) })

const renderNonCopyable = (content: React.ReactNode) => <span className="case-value-noncopyable">{content}</span>

const renderCaseLink = (link: CaseLink, datePrefix: string) => (
  <Space key={link.caseCode} size={8}>
    <Link to="/cases/$code" params={{ code: link.caseCode }}>
      {link.caseCode}
    </Link>
    {link.createdAt && (
      <Text type="secondary">
        {datePrefix} {formatDateTime(link.createdAt)}
      </Text>
    )}
  </Space>
)

const trimToNull = (value?: string | null): string | null => {
  const trimmed = (value ?? "").trim()
  return trimmed.length > 0 ? trimmed : null
}

const CasePage: React.FC<object> = () => {
  const params = useParams({ strict: false })
  const navigate = useNavigate()
  const code = params.code as string
  const matchRoute = useMatchRoute()
  const { message } = AntApp.useApp()
  const { notification } = useNotifications()
  const [isCustomStatusModalVisible, setIsStatusModalVisible] = useState(false)
  const screens = Grid.useBreakpoint()
  const isMobile = screens.md === false
  const [sheetTab, setSheetTab] = useState<string | null>(null)
  const { hasPermission } = useUserPermissions()

  const {
    data: caseData,
    isLoading: isCaseLoading,
    error: caseError,
  } = useQuery<Case>({
    queryKey: ["case", code],
    queryFn: () => CmsApiService.getCase(code),
    enabled: !!code,
  })

  const {
    data: caseLockData,
    isLoading: isCaseLockLoading,
    error: caseLockError,
  } = useQuery<CaseLockState>({
    queryKey: ["case-lock", code],
    queryFn: () => CmsApiService.getCaseLock(code),
    enabled: !!code,
  })

  const { data: caseUsageData } = useQuery<BalanceHistoryListResponse>({
    queryKey: ["case-usage", code],
    queryFn: () => BillingApiService.getUsageBySourceRef(code),
    enabled: !!code,
  })

  const { data: accountRegions } = useQuery({
    queryKey: ["account-regions"],
    queryFn: () => AmsApiService.getAccountRegions(),
    retry: false,
  })
  const enabledRegions = accountRegions?.regions.filter((r) => r.isEnabled) ?? []

  const queryClient = useQueryClient()

  const lockCaseMutation = useMutation({
    mutationFn: CmsApiService.lockCase,
    onSuccess: () => {
      message.success("Case locked successfully")
      queryClient.invalidateQueries({ queryKey: ["case", code] })
      queryClient.invalidateQueries({ queryKey: ["case-lock", code] })
      queryClient.invalidateQueries({ queryKey: ["case-history", code] })
    },
    onError: (error) => {
      notification.error(error, "Failed to lock case")
    },
  })

  const unlockCaseMutation = useMutation({
    mutationFn: CmsApiService.unlockCase,
    onSuccess: () => {
      message.success("Case unlocked successfully")
      queryClient.invalidateQueries({ queryKey: ["case", code] })
      queryClient.invalidateQueries({ queryKey: ["case-lock", code] })
      queryClient.invalidateQueries({ queryKey: ["case-history", code] })
    },
    onError: (error) => {
      notification.error(error, "Failed to unlock case")
    },
  })

  const interruptCaseSyncMutation = useMutation({
    mutationFn: CmsApiService.interruptCaseSync,
    onSuccess: () => {
      message.success("Sync interrupted successfully")
      queryClient.invalidateQueries({ queryKey: ["case", code] })
      queryClient.invalidateQueries({ queryKey: ["case-lock", code] })
      queryClient.invalidateQueries({ queryKey: ["case-history", code] })
    },
    onError: (error) => {
      notification.error(error, "Failed to interrupt sync")
    },
  })

  const deleteCaseMutation = useMutation({
    mutationFn: CmsApiService.deleteCase,
    onSuccess: () => {
      message.success("Case deleted successfully")
      queryClient.invalidateQueries({ queryKey: ["cases"] })
      navigate({ to: "/cases" })
    },
    onError: (error) => {
      notification.error(error, "Failed to delete case")
    },
  })

  const updateCaseMutation = useMutation({
    mutationFn: (payload: UpdateCaseRequest) => CmsApiService.updateCase(code, payload),
    onSuccess: () => {
      message.success("Case updated successfully")
      queryClient.invalidateQueries({ queryKey: ["case", code] })
      queryClient.invalidateQueries({ queryKey: ["case-history", code] })
      queryClient.invalidateQueries({ queryKey: ["cases"] })
    },
    onError: (error) => {
      notification.error(error, "Failed to update case")
    },
  })

  const handleLockUnlock = () => {
    if (caseLockData?.isLocked) {
      unlockCaseMutation.mutate(code)
    } else {
      lockCaseMutation.mutate(code)
    }
  }

  const showSetStatusModal = () => {
    setIsStatusModalVisible(true)
  }

  const handleCancelSetStatus = () => {
    setIsStatusModalVisible(false)
  }

  useEffect(() => {
    if (caseError) {
      notification.error(caseError, "Failed to load case")
    }
    if (caseLockError) {
      notification.error(caseLockError, "Failed to load case lock status")
    }
  }, [caseError, caseLockError, notification])

  const chargedUsageItems = caseUsageData?.items.filter((item) => Number(item.amountDelta) !== 0) ?? []

  const buildUpdatePayload = (overrides: Partial<UpdateCaseRequest>): UpdateCaseRequest => ({
    caseName: caseData?.caseName ?? "",
    patientFirstName: caseData?.patientFirstName ?? "",
    patientLastName: caseData?.patientLastName ?? "",
    caseType: (caseData?.caseType ?? null) as UpdateCaseRequest["caseType"],
    doctorFirstName: caseData?.doctorFirstName ?? null,
    doctorLastName: caseData?.doctorLastName ?? null,
    description: trimToNull(caseData?.description),
    externalId: caseData?.externalId ?? null,
    ...overrides,
  })

  const saveCase = (overrides: Partial<UpdateCaseRequest>) =>
    updateCaseMutation.mutateAsync(buildUpdatePayload(overrides))

  const canEditCase = !!caseData && hasPermission(PERMISSION_CODES.CMS_CASES_WRITE)
  const isEditDisabled = isCaseLockLoading || !caseLockData?.canBeModified
  const editDisabledTooltip = "Case is locked by another user"

  const refinedCaseLink = getRefinedCaseLink(caseData)
  const refinementLinks = getRefinementLinks(caseData)

  const caseDataForTable = caseData
    ? [
        {
          key: "doctor",
          field: "Doctor",
          value: formatFullName(caseData.doctorFirstName, caseData.doctorLastName),
          copyable: true,
        },
        {
          key: "patient",
          field: "Patient",
          value: formatFullName(caseData.patientFirstName, caseData.patientLastName),
          copyable: true,
        },
        {
          key: "caseName",
          field: "Name",
          value: caseData.caseName,
          copyable: true,
        },
        ...(refinedCaseLink
          ? [
              {
                key: "refinedCase",
                field: "Refinement for",
                value: refinedCaseLink.caseCode,
                copyable: false,
              },
            ]
          : []),
        ...(refinementLinks.length > 0
          ? [
              {
                key: "refinements",
                field: "Refinements",
                value: refinementLinks.map((link) => link.caseCode).join(", "),
                copyable: false,
              },
            ]
          : []),
        {
          key: "description",
          field: "Description",
          value: caseData.description,
          copyable: true,
        },
        {
          key: "caseType",
          field: "Product",
          value: formatCaseType(caseData.caseType),
          copyable: false,
        },
        ...(enabledRegions.length > 1
          ? [
              {
                key: "region",
                field: "Region",
                value: caseData.tags?.find((tag) => tag.name === "region")?.value,
                copyable: false,
              },
            ]
          : []),
        {
          key: "locked",
          field: "Locked",
          value: formatValue(caseLockData?.isLocked ?? false),
          copyable: false,
          status: caseLockData?.isLocked,
        },
        ...(caseLockData?.isSyncing
          ? [
              {
                key: "syncing",
                field: "Synchronizing",
                value: "Yes",
                copyable: false,
                status: true,
              } as const,
            ]
          : []),
        {
          key: "status",
          field: "Status",
          value: caseData.status,
          copyable: false,
        },
        {
          key: "approvalStatus",
          field: "Approval",
          value: getCaseStatusLabel(caseData.approvalStatus),
          copyable: false,
        },
        {
          key: "externalId",
          field: "External ID",
          value: caseData.externalId,
          copyable: true,
        },
        {
          key: "createdAt",
          field: "Created at",
          value: formatDateTime(caseData.createdAt),
          copyable: true,
          copyableValueOverride: caseData.createdAt,
        },
        {
          key: "updatedAt",
          field: "Updated at",
          value: formatDateTime(caseData.updatedAt),
          copyable: true,
          copyableValueOverride: caseData.updatedAt,
        },
        ...(chargedUsageItems.length
          ? [
              {
                key: "credits",
                field: "Credits",
                value: "",
                copyable: false,
              },
            ]
          : []),
        ...(hasPermission(PERMISSION_CODES.ROOT_ADMIN)
          ? [
              {
                key: "accountName",
                field: "Account Name",
                value: caseData.accountName || "-",
                copyable: true,
              },
              {
                key: "accountUid",
                field: "Account UID",
                value: caseData.accountUid || "-",
                copyable: true,
              },
            ]
          : []),
      ]
    : []

  const caseColumns = [
    {
      title: "Field",
      dataIndex: "field",
      key: "field",
      width: 120,
      render: (text: string) => <Text strong>{text}</Text>,
    },
    {
      title: "Value",
      dataIndex: "value",
      key: "value",
      render: (value: string | null | undefined, record: CaseColumn) => {
        if (record.field === "Locked") {
          return renderNonCopyable(
            <Space>
              <Badge color={record.status ? "red" : "green"} text={value} />
              <Button
                type="default"
                size="small"
                onClick={handleLockUnlock}
                disabled={isCaseLockLoading || (record.status && !caseLockData?.canBeUnlocked)}
              >
                {record.status ? "Unlock" : "Lock"}
              </Button>
            </Space>,
          )
        }
        if (record.field === "Synchronizing") {
          return renderNonCopyable(
            <Space>
              <Badge color="blue" text={value} />
              <Button
                type="primary"
                size="small"
                onClick={() => interruptCaseSyncMutation.mutate(code)}
                disabled={
                  isCaseLockLoading || !caseLockData?.canSyncingBeInterrupted || interruptCaseSyncMutation.isPending
                }
              >
                Interrupt
              </Button>
            </Space>,
          )
        }
        if (record.field === "Region") {
          return renderNonCopyable(
            <CaseRegionField
              caseCode={code}
              caseAccountUid={caseData?.accountUid}
              region={value ?? undefined}
              regions={enabledRegions}
            />,
          )
        }
        if (record.field === "Status") {
          return renderNonCopyable(
            <Space>
              <CaseStatusTag status={caseData?.status} />
              <Button type="default" size="small" icon={<EditOutlined />} onClick={showSetStatusModal}>
                Set Status
              </Button>
            </Space>,
          )
        }
        if (record.field === "Credits") {
          return (
            <Space orientation="vertical" size={2}>
              {chargedUsageItems.map((item, index) => {
                const credits = Math.abs(Number(item.amountDelta))
                return (
                  <Text key={`${item.createdAt}-${index}`}>
                    Credits charged: {credits} at export on {new Date(item.createdAt).toLocaleDateString()}
                  </Text>
                )
              })}
            </Space>
          )
        }
        if (record.field === "Product") {
          return renderNonCopyable(<CaseTypeTag caseType={caseData?.caseType} />)
        }
        if (record.field === "Refinement for") {
          return renderNonCopyable(refinedCaseLink && renderCaseLink(refinedCaseLink, "Refined"))
        }
        if (record.field === "Refinements") {
          return renderNonCopyable(
            <Space orientation="vertical" size={2}>
              {refinementLinks.map((link) => renderCaseLink(link, "Created"))}
            </Space>,
          )
        }
        if (record.field === "Approval") {
          return renderNonCopyable(
            <Space>
              {caseData?.approvalStatus ? (
                <Tag color={getCaseStatusColor(caseData?.approvalStatus)}>{value}</Tag>
              ) : (
                value
              )}
            </Space>,
          )
        }
        if (record.field === "Doctor") {
          return (
            <CaseAssignedAccess
              caseCode={code}
              accountUid={caseData?.accountUid}
              createdByUid={caseData?.createdByUid}
              doctorField={
                <CaseDoctorField
                  value={value ?? ""}
                  doctorFirstName={caseData?.doctorFirstName ?? ""}
                  doctorLastName={caseData?.doctorLastName ?? ""}
                  onSave={([firstName, lastName]) =>
                    saveCase({ doctorFirstName: trimToNull(firstName), doctorLastName: trimToNull(lastName) })
                  }
                  isSaving={updateCaseMutation.isPending}
                  canEdit={canEditCase}
                  editDisabled={isEditDisabled}
                  disabledTooltip={editDisabledTooltip}
                />
              }
            />
          )
        }
        if (record.field === "Patient") {
          return (
            <EditableField
              display={<Copyable value={value}>{value || "-"}</Copyable>}
              inputs={[
                {
                  value: caseData?.patientFirstName ?? "",
                  placeholder: "First name",
                  required: true,
                  ariaLabel: "Patient first name",
                },
                {
                  value: caseData?.patientLastName ?? "",
                  placeholder: "Last name",
                  required: true,
                  ariaLabel: "Patient last name",
                },
              ]}
              onSave={([firstName, lastName]) => saveCase({ patientFirstName: firstName, patientLastName: lastName })}
              isSaving={updateCaseMutation.isPending}
              canEdit={canEditCase}
              editDisabled={isEditDisabled}
              disabledTooltip={editDisabledTooltip}
            />
          )
        }
        if (record.field === "Name") {
          return (
            <EditableField
              display={<Copyable value={value}>{value || "-"}</Copyable>}
              inputs={[
                { value: caseData?.caseName ?? "", placeholder: "Case name", required: true, ariaLabel: "Case name" },
              ]}
              onSave={([caseName]) => saveCase({ caseName })}
              isSaving={updateCaseMutation.isPending}
              canEdit={canEditCase}
              editDisabled={isEditDisabled}
              disabledTooltip={editDisabledTooltip}
            />
          )
        }
        if (record.field === "Description") {
          return (
            <EditableField
              display={<Copyable value={value}>{value || "-"}</Copyable>}
              inputs={[{ value: caseData?.description ?? "", placeholder: "Description", ariaLabel: "Description" }]}
              onSave={([description]) => saveCase({ description: trimToNull(description) })}
              isSaving={updateCaseMutation.isPending}
              canEdit={canEditCase}
              editDisabled={isEditDisabled}
              disabledTooltip={editDisabledTooltip}
              multiline
            />
          )
        }
        if (record.field === "External ID") {
          return (
            <EditableField
              display={<Copyable value={value}>{value || "-"}</Copyable>}
              inputs={[{ value: caseData?.externalId ?? "", placeholder: "External ID", ariaLabel: "External ID" }]}
              onSave={([externalId]) => saveCase({ externalId: trimToNull(externalId) })}
              isSaving={updateCaseMutation.isPending}
              canEdit={canEditCase}
              editDisabled={isEditDisabled}
              disabledTooltip={editDisabledTooltip}
            />
          )
        }
        if (record.copyable) {
          return <Copyable value={record.copyableValueOverride ?? value}>{value}</Copyable>
        }
        return renderNonCopyable(value)
      },
    },
  ]

  if (hasPermission(PERMISSION_CODES.ROOT_ADMIN)) {
    if (matchRoute({ to: "/cases/$code/embedded/doctor" })) return <CaseEmbeddedViewer caseCode={code} />
    if (matchRoute({ to: "/cases/$code/embedded/client" })) return <CaseClientViewer caseCode={code} />
  }

  return (
    <>
      {isCaseLoading ? (
        <CaseSkeleton />
      ) : (
        <>
          <div className="case-page-header">
            <Title className="page-card-title" level={3}>
              <span>Case: </span>
              <Copyable value={caseData?.code ?? code}>{caseData?.code ?? code}</Copyable>
            </Title>
            <CaseHeaderActions caseCode={code} />
          </div>
          <Row className="case-details-row">
            <Col xs={24} sm={24} md={14} className="case-details-table">
              <Card classNames={{ root: "case-container page-card", body: "page-card-body" }}>
                <Table
                  dataSource={caseDataForTable}
                  columns={caseColumns}
                  rowClassName={getCaseRowClassName}
                  pagination={false}
                  showHeader={false}
                  size="small"
                />
                <Space wrap className="case-card-footer-container">
                  <CaseActions caseCode={code} onDelete={() => deleteCaseMutation.mutate(code)} />
                  {caseData && !isRefinementCase(caseData) && (
                    <RequirePermission permissions={[PERMISSION_CODES.ALLOW_CREATE_NEW_CASE]}>
                      <Button
                        icon={<BranchesOutlined />}
                        onClick={() => navigate({ to: "/cases/new", search: { refinedCaseCode: code } })}
                      >
                        Create Refinement
                      </Button>
                    </RequirePermission>
                  )}
                  <RequirePermission permissions={[PERMISSION_CODES.ROOT_ADMIN]}>
                    <CaseCopyActions caseCode={code} />
                  </RequirePermission>
                </Space>
              </Card>
            </Col>
            {!isMobile && (
              <Col xs={24} sm={24} md={10} className="case-side-column">
                <CommentsCard key={code} caseCode={code} />
              </Col>
            )}
          </Row>
        </>
      )}

      {isMobile ? (
        <>
          <div className="case-sheet-buttons">
            <Button size="large" icon={<MessageOutlined />} onClick={() => setSheetTab("comments")}>
              Comments
            </Button>
            <Button size="large" icon={<FileOutlined />} onClick={() => setSheetTab("files")}>
              Files
            </Button>
            <Button size="large" icon={<HistoryOutlined />} onClick={() => setSheetTab("history")}>
              History
            </Button>
          </div>
          <Drawer
            placement="right"
            size="100%"
            open={sheetTab !== null}
            onClose={() => setSheetTab(null)}
            title={`Case ${code}`}
            closable={{ placement: "end" }}
            classNames={{ root: "case-sheet", body: "case-sheet-body" }}
          >
            <DetailsPanel caseCode={code} withComments activeKey={sheetTab ?? "comments"} onTabChange={setSheetTab} />
          </Drawer>
        </>
      ) : (
        <DetailsPanel caseCode={code} />
      )}

      <CustomStatusModal
        status={caseData?.status}
        isOpened={isCustomStatusModalVisible}
        caseCode={code}
        onCancel={handleCancelSetStatus}
      />
    </>
  )
}

export default CasePage
