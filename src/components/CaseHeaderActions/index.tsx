import {
  ArrowUpOutlined,
  CopyOutlined,
  DesktopOutlined,
  DownOutlined,
  LinkOutlined,
  UserSwitchOutlined,
} from "@ant-design/icons"
import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { App as AntApp, Button, Dropdown, Tooltip, Typography } from "antd"
import cn from "classnames"
import type React from "react"

import "./styles.css"
import { CmsApiService } from "../../services"
import type { PatientSharedLink } from "../../services/cms-api.service.ts"
import { PERMISSION_CODES } from "../../types/auth.ts"
import { copyToClipboard } from "../../utils/clipboard.util.ts"
import { formatDate } from "../../utils/format-value.util.ts"
import RequirePermission from "../RequirePermission"

const isExpired = (link: PatientSharedLink) => !!link.expiresAt && new Date(link.expiresAt).getTime() < Date.now()

interface CaseHeaderActionsProps {
  caseCode: string
}

const CaseHeaderActions: React.FC<CaseHeaderActionsProps> = ({ caseCode }) => {
  const { message } = AntApp.useApp()
  const navigate = useNavigate()

  const { data: applicationLinks } = useQuery({
    queryKey: ["case-application-links", caseCode],
    queryFn: () => CmsApiService.getCaseApplicationLinks(caseCode),
    enabled: !!caseCode,
  })

  const copyLink = async (url: string, label: string) => {
    if (await copyToClipboard(url)) {
      message.success(`${label} copied to clipboard`)
    } else {
      message.error("Failed to copy link")
    }
  }

  if (!applicationLinks) {
    return null
  }

  const { appLink: appUrl, viewerLink: doctorViewerUrl, patientViewerLinks: sharedLinks } = applicationLinks

  const patientViewerButton = (
    <Button
      className="patient-viewer-button"
      disabled={sharedLinks.length === 0}
      icon={<DownOutlined />}
      iconPlacement="end"
    >
      Patient Viewer
    </Button>
  )

  const patientLinksPanel = (
    <div className="patient-viewer-panel">
      <div className="patient-viewer-panel-hint">
        <span>Share case access with patients or doctors.</span>
        <span>Multiple setups can exist for one case.</span>
      </div>
      <div className="patient-viewer-links">
        {sharedLinks.map((link) => {
          const name = link.revisionName || link.filePaths.join(", ") || "-"
          const expired = isExpired(link)
          return (
            <div key={link.ref} className={cn("patient-viewer-link", { "is-expired": expired })}>
              <div className="patient-viewer-link-info">
                <Typography.Text strong ellipsis={{ tooltip: name }} className="patient-viewer-link-name">
                  {name}
                </Typography.Text>
                <span className="patient-viewer-link-expiry">
                  {link.expiresAt ? `${expired ? "Expired" : "Expires"} ${formatDate(link.expiresAt)}` : "No expiry"}
                </span>
              </div>
              <div className="patient-viewer-link-actions">
                <Tooltip title="Open in new tab">
                  <Button
                    type="text"
                    size="small"
                    icon={<ArrowUpOutlined rotate={45} />}
                    href={link.viewerLinkUrl}
                    target="_blank"
                    aria-label="Open patient viewer in a new tab"
                  />
                </Tooltip>
                <Tooltip title="Copy link">
                  <Button
                    type="text"
                    size="small"
                    icon={<CopyOutlined />}
                    onClick={() => copyLink(link.viewerLinkUrl, "Patient viewer link")}
                    aria-label="Copy patient viewer link"
                  />
                </Tooltip>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )

  return (
    <div className="case-header-actions">
      <a className="case-header-link" href={appUrl} target="_blank" rel="noreferrer">
        Design Application
        <ArrowUpOutlined rotate={45} />
      </a>
      <span className="case-header-actions-group">
        <a className="case-header-link" href={doctorViewerUrl} target="_blank" rel="noreferrer">
          Doctor Viewer
          <ArrowUpOutlined rotate={45} />
        </a>
        <RequirePermission permissions={[PERMISSION_CODES.ROOT_ADMIN]}>
          <Tooltip title="Open in the portal">
            <Button
              type="text"
              size="small"
              className="case-header-copy-link"
              icon={<DesktopOutlined />}
              onClick={() => navigate({ to: "/cases/$code/embedded/doctor", params: { code: caseCode } })}
              aria-label="Open doctor viewer in the portal"
            />
          </Tooltip>
          <Tooltip title="Open as client: through the account's embedding setup">
            <Button
              type="text"
              size="small"
              className="case-header-copy-link"
              icon={<UserSwitchOutlined />}
              onClick={() => navigate({ to: "/cases/$code/embedded/client", params: { code: caseCode } })}
              aria-label="Open doctor viewer as the client sees it"
            />
          </Tooltip>
        </RequirePermission>
        <Button
          type="text"
          size="small"
          className="case-header-copy-link"
          icon={<LinkOutlined />}
          onClick={() => copyLink(doctorViewerUrl, "Doctor viewer link")}
          title="Copy doctor viewer link"
          aria-label="Copy doctor viewer link"
        />
      </span>
      {sharedLinks.length === 0 ? (
        <Tooltip
          styles={{ root: { maxWidth: 320 } }}
          title={
            <div className="patient-viewer-hint">
              <span className="patient-viewer-hint-title">Patient viewer link was not generated</span>
              <span>
                Please go to smileinspector application and generate a link to patient viewer for a setup of your choice
              </span>
              <Button size="small" href={appUrl} target="_blank">
                Go to Application
              </Button>
            </div>
          }
        >
          {patientViewerButton}
        </Tooltip>
      ) : (
        <Dropdown trigger={["click"]} placement="bottomRight" popupRender={() => patientLinksPanel}>
          {patientViewerButton}
        </Dropdown>
      )}
    </div>
  )
}

export default CaseHeaderActions
