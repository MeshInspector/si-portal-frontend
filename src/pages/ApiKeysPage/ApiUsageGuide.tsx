import { Collapse, Typography } from "antd"
import CodeBlock from "../../components/CodeBlock"
import { resolveApiBaseUrl } from "../../services/api-client.ts"

const { Paragraph, Text, Title } = Typography

const stripTrailingSlash = (url: string) => url.replace(/\/+$/, "")

const tokenApiUrl = stripTrailingSlash(resolveApiBaseUrl(import.meta.env.VITE_TOKEN_API_URL))
const cmsApiUrl = stripTrailingSlash(resolveApiBaseUrl(import.meta.env.VITE_CMS_API_URL))

const issueTokenSnippet = `curl -X POST "${tokenApiUrl}/v1/tokens/issue" \\
  -H "Content-Type: application/json" \\
  -d '{
    "apiKey": "key-XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
    "permissions": ["cms_cases_read"]
  }'`

const issueTokenResponse = `{
  "token": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...",
  "tokenId": "PT0123456789ABCDEF",
  "accountUid": "6f3c1e5a-6d4b-4a9e-9a1f-2c7d8e5b4a31",
  "serviceUserUid": "0b9d4c72-18a5-4f63-9a0e-7c1d2f6b8e44",
  "caseCode": null,
  "permissionsAllowed": ["cms_cases_read"],
  "expireAt": 1774962599000,
  "expiryDate": "2026-03-31T10:29:59Z"
}`

const listCasesSnippet = `curl "${cmsApiUrl}/v1/cases?page=0&size=10&sort=createdAt,desc" \\
  -H "Authorization: Bearer $ACCESS_TOKEN"`

const listCasesResponse = `{
  "items": [
    {
      "code": "CASE-1",
      "caseName": "Upper arch alignment",
      "patientFirstName": "Jane",
      "patientLastName": "Doe",
      "caseType": "ALIGNERS",
      "status": "IN_PROGRESS",
      "createdAt": "2026-03-30T09:12:44Z",
      "updatedAt": "2026-03-31T08:01:10Z"
    }
  ],
  "totalCount": 1,
  "totalPages": 1,
  "pageNumber": 0,
  "hasNext": false,
  "hasPrev": false
}`

const endToEndSnippet = `ACCESS_TOKEN=$(curl -s -X POST "${tokenApiUrl}/v1/tokens/issue" \\
  -H "Content-Type: application/json" \\
  -d '{"apiKey": "key-XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX", "permissions": ["cms_cases_read"]}' \\
  | jq -r '.token')

curl -s "${cmsApiUrl}/v1/cases?page=0&size=10" \\
  -H "Authorization: Bearer $ACCESS_TOKEN" \\
  | jq '.items[] | {code, caseName, status}'`

const guideBody = (
  <div className="api-guide">
    <section className="api-guide-step">
      <Title level={5}>1. Create an API key</Title>
      <Paragraph type="secondary">
        Use <Text strong>Create API key</Text> above. The key authenticates on behalf of your whole organization — keep
        it secret and never ship it to a browser or a mobile app.
      </Paragraph>
    </section>

    <section className="api-guide-step">
      <Title level={5}>2. Exchange the key for a short-lived access token</Title>
      <Paragraph type="secondary">
        The key itself is not accepted by the API. Trade it for an access token first — no user sign-in is involved.
      </Paragraph>
      <CodeBlock language="bash" code={issueTokenSnippet} />
      <Paragraph type="secondary" className="api-guide-caption">
        <Text code>201 Created</Text>
      </Paragraph>
      <CodeBlock language="json" code={issueTokenResponse} />
      <Paragraph type="secondary">
        <Text code>permissions</Text> is optional — omit it to receive every permission your integration is allowed to
        use. The token is short-lived: <Text code>expiryDate</Text> is the ISO-8601 expiration time and{" "}
        <Text code>expireAt</Text> the same moment in epoch milliseconds. Request a new token once it expires; repeated
        calls made while a token is still valid return that same token instead of issuing a new one.
      </Paragraph>
    </section>

    <section className="api-guide-step">
      <Title level={5}>3. Call the API with the token</Title>
      <Paragraph type="secondary">
        Pass the token as a <Text code>Bearer</Text> token. For example, to list the cases available to your
        organization:
      </Paragraph>
      <CodeBlock language="bash" code={listCasesSnippet} />
      <Paragraph type="secondary" className="api-guide-caption">
        <Text code>200 OK</Text>
      </Paragraph>
      <CodeBlock language="json" code={listCasesResponse} />
      <Paragraph type="secondary">
        <Text code>page</Text> is zero-based and <Text code>size</Text> defaults to 10. A request with an expired token
        answers <Text code>401 Unauthorized</Text> — issue a new one and retry.
      </Paragraph>
    </section>

    <section className="api-guide-step">
      <Title level={5}>Both steps together</Title>
      <CodeBlock language="bash" code={endToEndSnippet} />
    </section>
  </div>
)

const ApiUsageGuide = () => (
  <Collapse
    ghost
    className="api-guide-collapse"
    items={[
      {
        key: "api-usage",
        label: (
          <span className="api-guide-label">
            <Text strong>How to use an API key</Text>
            <Text type="secondary">Issue an access token with your key, then call the API with that token</Text>
          </span>
        ),
        children: guideBody,
      },
    ]}
  />
)

export default ApiUsageGuide
