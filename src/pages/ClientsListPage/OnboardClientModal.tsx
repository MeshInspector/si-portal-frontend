import { useQuery } from "@tanstack/react-query"
import { Checkbox, Form, Input, Modal, Select, Typography } from "antd"
import { useState } from "react"

import { AmsApiService } from "../../services"
import type { CreateSubAccountRequest } from "../../types/account.ts"

const { Text } = Typography

const EMAIL_SEPARATORS = [",", ";", " ", "\n"]
const MAX_EMAILS = 10

const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

interface OnboardClientModalProps {
  open: boolean
  isLoading: boolean
  onCancel: () => void
  onSubmit: (request: CreateSubAccountRequest) => void
}

const OnboardClientModal = ({ open, isLoading, onCancel, onSubmit }: OnboardClientModalProps) => {
  const [accountName, setAccountName] = useState("")
  const [emails, setEmails] = useState<string[]>([])
  const [checkedRegions, setCheckedRegions] = useState<string[]>()
  const [region, setRegion] = useState<string>()

  const { data: accountRegions, isLoading: isRegionsLoading } = useQuery({
    queryKey: ["account-regions"],
    queryFn: () => AmsApiService.getAccountRegions(),
    enabled: open,
  })

  const regionOptions = accountRegions?.regions
    .filter((r) => r.isEnabled)
    .map((r) => ({ label: r.name, value: r.region }))
  const enabledRegions = checkedRegions ?? (accountRegions ? [accountRegions.defaultRegion] : [])
  const defaultRegion =
    [region, accountRegions?.defaultRegion].find((r) => r && enabledRegions.includes(r)) ?? enabledRegions[0]

  const normalizedEmails = emails.map((email) => email.trim().toLowerCase()).filter(Boolean)
  const invalidEmails = normalizedEmails.filter((email) => !isValidEmail(email))
  const uniqueEmailCount = new Set(normalizedEmails).size
  const hasTooManyEmails = uniqueEmailCount > MAX_EMAILS
  const canSubmit =
    accountName.trim().length > 0 && normalizedEmails.length > 0 && invalidEmails.length === 0 && !hasTooManyEmails

  const reset = () => {
    setAccountName("")
    setEmails([])
    setCheckedRegions(undefined)
    setRegion(undefined)
  }

  const handleSubmit = () => {
    if (!canSubmit) return
    onSubmit({
      accountName: accountName.trim(),
      emails: [...new Set(normalizedEmails)],
      defaultRegion,
      enabledRegions: enabledRegions.length > 0 ? enabledRegions : undefined,
    })
  }

  return (
    <Modal
      title="Onboard a new client"
      open={open}
      onCancel={onCancel}
      onOk={handleSubmit}
      okText="Create client & send invites"
      okButtonProps={{ disabled: !canSubmit }}
      confirmLoading={isLoading}
      afterClose={reset}
      destroyOnHidden
    >
      <Form layout="vertical">
        <Form.Item label="Client name" required>
          <Input
            placeholder="e.g. Bright Smile Dental"
            value={accountName}
            onChange={(event) => setAccountName(event.target.value)}
            maxLength={255}
          />
        </Form.Item>
        <Form.Item
          label="Team emails"
          required
          validateStatus={invalidEmails.length || hasTooManyEmails ? "error" : undefined}
          help={
            invalidEmails.length
              ? `Invalid email: ${invalidEmails.join(", ")}`
              : hasTooManyEmails
                ? `At most ${MAX_EMAILS} emails can be invited at once (${uniqueEmailCount} entered)`
                : `Paste or type up to ${MAX_EMAILS} emails separated by commas, spaces or new lines`
          }
        >
          <Select
            mode="tags"
            placeholder="doctor@clinic.com, assistant@clinic.com"
            value={emails}
            onChange={setEmails}
            tokenSeparators={EMAIL_SEPARATORS}
            open={false}
            suffixIcon={null}
          />
        </Form.Item>
        <Form.Item label="Case storage regions">
          <Checkbox.Group
            value={enabledRegions}
            options={regionOptions}
            onChange={(checked: string[]) => checked.length > 0 && setCheckedRegions(checked)}
          />
        </Form.Item>
        <Form.Item label="Default region" help="The client chooses from these regions when creating a case.">
          <Select
            placeholder="Select region"
            loading={isRegionsLoading}
            value={defaultRegion}
            onChange={setRegion}
            options={regionOptions?.filter((o) => enabledRegions.includes(o.value))}
          />
        </Form.Item>
      </Form>
      <Text type="secondary">
        Each person gets an invitation to join the client organization as Account Administrator, Account Owner and
        Technician. The client starts with an empty credit balance.
      </Text>
    </Modal>
  )
}

export default OnboardClientModal
