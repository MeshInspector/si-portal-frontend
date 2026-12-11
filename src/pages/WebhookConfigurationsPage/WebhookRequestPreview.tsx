import { Typography } from "antd"

import CodeBlock from "../../components/CodeBlock"
import { isHttpsUrl } from "../../types/webhook-configuration.ts"

const { Paragraph, Text } = Typography

const SAMPLE_EVENT_ID = "3b1f6c2e-8d4a-4f7b-9c1e-5a2d7e9f0b13"
const SAMPLE_ACCOUNT_UID = "6f3c1e5a-6d4b-4a9e-9a1f-2c7d8e5b4a31"
const SAMPLE_TOKEN = "whk-9C1E5A2D7E9F4B13A6D84F7B3B1F6C2E"
const FALLBACK_URL = "https://example.com/webhooks"

const caseData = { caseCode: "CASE-1" }
const revisionData = {
  caseCode: "CASE-1",
  revisionUid: "8e2b4c6d-1a3f-4e5b-9c7d-0f2a4b6c8d1e",
  initiatedBy: "Jane Smith",
  initiatedByUid: "c4a7e2f1-5b3d-4e8a-9f6c-1d2b3a4c5e6f",
}
const lockData = { caseCode: "CASE-1", userUid: "c4a7e2f1-5b3d-4e8a-9f6c-1d2b3a4c5e6f" }

const SAMPLE_DATA: Record<string, object> = {
  CASE_CREATED: caseData,
  CASE_FILES_CHANGED: caseData,
  REVISION_REJECTED: { ...revisionData, comment: "Please adjust the attachments on tooth 11" },
  REVISION_APPROVED: revisionData,
  CASE_STATUS_CHANGED: { caseCode: "CASE-1", fromStatus: "IN_REVIEW", toStatus: "APPROVED" },
  CASE_LOCKED: lockData,
  CASE_UNLOCKED: lockData,
}

const buildSampleRequest = (eventType: string, url: string) => {
  const { host, pathname, search } = new URL(isHttpsUrl(url) ? url.trim() : FALLBACK_URL)
  const body = {
    eventId: SAMPLE_EVENT_ID,
    eventType,
    accountUid: SAMPLE_ACCOUNT_UID,
    time: "2026-10-07T10:00:00Z",
    version: 1,
    data: SAMPLE_DATA[eventType] ?? {},
  }
  return `POST ${pathname}${search} HTTP/1.1
Host: ${host}
Content-Type: application/json
Authorization: Bearer ${SAMPLE_TOKEN}
X-Webhook-Event-Id: ${SAMPLE_EVENT_ID}

${JSON.stringify(body, null, 2)}`
}

interface WebhookRequestPreviewProps {
  eventType: string
  url?: string
}

const REVISION_EVENT_TYPES = ["REVISION_APPROVED", "REVISION_REJECTED"]

const WebhookRequestPreview = ({ eventType, url = "" }: WebhookRequestPreviewProps) => (
  <div>
    <Paragraph type="secondary">Your endpoint will receive a request like this:</Paragraph>
    <CodeBlock language="http" code={buildSampleRequest(eventType, url)} />
    <ul className="webhook-request-notes">
      <li>
        Check the <Text code>Authorization</Text> header and reject requests whose token does not match the one shown
        after saving. Saving the webhook again issues a new token.
      </li>
      <li>
        Respond with any <Text code>2xx</Text> status within 5 seconds. Timeouts, <Text code>5xx</Text> and{" "}
        <Text code>429</Text> responses are retried up to 3 times, other responses and redirects are not.
      </li>
      {REVISION_EVENT_TYPES.includes(eventType) && (
        <li>
          <Text code>initiatedBy</Text> is the full name of the user who{" "}
          {eventType === "REVISION_REJECTED" ? "rejected" : "approved"} the setup, or their email if the name is not
          set, and <Text code>initiatedByUid</Text> is that user's id.
          {eventType === "REVISION_REJECTED" && (
            <>
              {" "}
              <Text code>comment</Text> is the optional rejection comment and is <Text code>null</Text> when none was
              given.
            </>
          )}
        </li>
      )}
      <li>
        The same event can arrive more than once — use <Text code>eventId</Text> to skip duplicates.
      </li>
    </ul>
  </div>
)

export default WebhookRequestPreview
