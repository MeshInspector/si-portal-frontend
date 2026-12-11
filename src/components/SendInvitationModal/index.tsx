import { Input, Modal, Select } from "antd"
import { useState } from "react"

import "./styles.css"
import { useAccounts } from "../../hooks/use-accounts.hook.ts"
import { useRoles } from "../../hooks/use-roles.hook.ts"
import { PERMISSION_CODES } from "../../types/auth.ts"
import { DEBOUNCE_MIN_LENGTH } from "../../types/constants.ts"
import type { RoleExtendedDto } from "../../types/role.ts"
import RequirePermission from "../RequirePermission"

const { Option } = Select

const REDIRECT_OPTION_PORTAL = "portal"
const REDIRECT_OPTION_SMILE_WEB = "smileinspector-web"
const REDIRECT_OPTION_SMILE_DESKTOP = "smileinspector-desktop"
const REDIRECT_OPTION_CUSTOM = "custom"

const REDIRECT_OPTIONS = [
  { value: REDIRECT_OPTION_PORTAL, label: "Portal" },
  { value: REDIRECT_OPTION_SMILE_WEB, label: "SmileInspector Web" },
  { value: REDIRECT_OPTION_SMILE_DESKTOP, label: "SmileInspector Desktop" },
  { value: REDIRECT_OPTION_CUSTOM, label: "Custom" },
] as const

const hasProtocol = (url: string) => /:\/\//.test(url.trim())

const mapRedirectOptionToUrl = (option: string): string => {
  const upperDomain = import.meta.env.VITE_UPPER_DOMAIN_NAME
  switch (option) {
    case REDIRECT_OPTION_PORTAL:
      return `https://portal.${upperDomain}`
    case REDIRECT_OPTION_SMILE_WEB:
      return `https://app.${upperDomain}`
    case REDIRECT_OPTION_SMILE_DESKTOP:
      return "smileinspector://auth"
    default:
      return option
  }
}

interface SendInvitationModalProps {
  open: boolean
  onCancel: () => void
  onSend: (email: string, roleUids: string[], accountUid: string | undefined, redirectTo: string | undefined) => void
  isLoading?: boolean
  accountUid?: string
}

const isValidEmail = (email: string) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

const SendInvitationModal = ({ open, onCancel, onSend, isLoading = false, accountUid }: SendInvitationModalProps) => {
  const [invitationEmail, setInvitationEmail] = useState("")
  const [selectedRoleUids, setSelectedRoleUids] = useState<string[]>([])
  const [selectedAccountUid, setSelectedAccountUid] = useState<string | undefined>(undefined)
  const [redirectOption, setRedirectOption] = useState<string>(REDIRECT_OPTION_PORTAL)
  const [customRedirectUrl, setCustomRedirectUrl] = useState("")

  const targetAccountUid = accountUid ?? selectedAccountUid
  const { roles, isLoading: isLoadingRoles } = useRoles({
    enabled: open,
    accountUid: targetAccountUid,
  })
  const {
    accounts,
    isLoading: isSearchingAccounts,
    accountSearchTerm,
    setAccountSearchTerm,
    debouncedAccountTerm,
  } = useAccounts({ enabled: open && !accountUid })

  const isCustomRedirectInvalid =
    redirectOption === REDIRECT_OPTION_CUSTOM && (customRedirectUrl.trim() === "" || !hasProtocol(customRedirectUrl))

  const resolveRedirectTo = (): string | undefined => {
    if (redirectOption === REDIRECT_OPTION_CUSTOM) {
      const url = customRedirectUrl.trim()
      return hasProtocol(url) ? url : undefined
    }
    return mapRedirectOptionToUrl(redirectOption)
  }

  const handleSend = () => {
    if (!invitationEmail.trim() || isCustomRedirectInvalid || selectedRoleUids.length === 0) return
    onSend(invitationEmail.trim(), selectedRoleUids, targetAccountUid, resolveRedirectTo())
    handleCancel()
  }

  const handleCancel = () => {
    setInvitationEmail("")
    setSelectedRoleUids([])
    setSelectedAccountUid(undefined)
    setRedirectOption(REDIRECT_OPTION_PORTAL)
    setCustomRedirectUrl("")
    setAccountSearchTerm("")
    onCancel()
  }

  return (
    <Modal
      title="Send Invitation"
      open={open}
      onOk={handleSend}
      onCancel={handleCancel}
      okText="Send"
      cancelText="Cancel"
      confirmLoading={isLoading}
      okButtonProps={{
        disabled:
          !invitationEmail.trim() ||
          !isValidEmail(invitationEmail.trim()) ||
          isCustomRedirectInvalid ||
          selectedRoleUids.length === 0,
      }}
    >
      <div className="send-invitation-modal-content">
        <div className="send-invitation-field">
          <span className="send-invitation-label">Email</span>
          <Input
            placeholder="Enter email address"
            value={invitationEmail}
            onChange={(e) => setInvitationEmail(e.target.value)}
            onPressEnter={handleSend}
            disabled={isLoading}
            type="email"
          />
        </div>
        <div className="send-invitation-field">
          <span className="send-invitation-label">Redirect after sign-in</span>
          <Select
            className="send-invitation-redirect-select"
            value={redirectOption}
            onChange={setRedirectOption}
            options={REDIRECT_OPTIONS.map((o) => ({ label: o.label, value: o.value }))}
            disabled={isLoading}
          />
          {redirectOption === REDIRECT_OPTION_CUSTOM && (
            <Input
              className="send-invitation-custom-redirect"
              placeholder="Enter URL with protocol (e.g. https://...)"
              value={customRedirectUrl}
              onChange={(e) => setCustomRedirectUrl(e.target.value)}
              disabled={isLoading}
              status={customRedirectUrl.trim() && !hasProtocol(customRedirectUrl) ? "error" : undefined}
            />
          )}
        </div>
        <div className="send-invitation-field">
          <span className="send-invitation-label">Roles</span>
          <Select
            mode="multiple"
            placeholder="Select at least one role"
            value={selectedRoleUids}
            onChange={setSelectedRoleUids}
            disabled={isLoading || isLoadingRoles}
            loading={isLoadingRoles}
            allowClear
            showSearch={{
              filterOption: (input, option) => (option?.label ?? "").toLowerCase().includes(input.toLowerCase()),
            }}
            options={roles.map((role: RoleExtendedDto) => ({
              label: role.name,
              value: role.uid,
            }))}
          />
        </div>
        {accountUid ? null : (
          <RequirePermission permissions={[PERMISSION_CODES.ROOT_ADMIN]}>
            <div className="send-invitation-field">
              <span className="send-invitation-label">Account</span>
              <Select
                placeholder="Select account (optional)"
                showSearch={{
                  filterOption: false,
                  searchValue: accountSearchTerm,
                  onSearch: (value: string) => setAccountSearchTerm(value),
                }}
                onChange={(value: string | undefined) => {
                  setSelectedAccountUid(value)
                  setSelectedRoleUids([])
                }}
                notFoundContent={
                  debouncedAccountTerm.length < DEBOUNCE_MIN_LENGTH
                    ? `Type at least ${DEBOUNCE_MIN_LENGTH} characters to search`
                    : undefined
                }
                loading={isSearchingAccounts}
                allowClear
                value={selectedAccountUid}
                disabled={isLoading}
              >
                {accounts.map((account) => (
                  <Option key={account.uid} value={account.uid}>
                    {account.accountName}
                  </Option>
                ))}
              </Select>
            </div>
          </RequirePermission>
        )}
      </div>
    </Modal>
  )
}

export default SendInvitationModal
