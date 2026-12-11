import { useQuery } from "@tanstack/react-query"
import { Descriptions, Tag, Typography } from "antd"

import CodeBlock from "../../components/CodeBlock"
import { AmsApiService } from "../../services"
import type { ExternalIdpResponse } from "../../types/external-idp.ts"
import AttributeMappingsTableView from "./AttributeMappingsTableView"
import IdpSetupInstructions from "./IdpSetupInstructions"
import { buildViewerWidgetSnippet } from "./viewer-widget-snippet.ts"

const { Paragraph } = Typography

const IdpDetailsView = ({ config }: { config: ExternalIdpResponse }) => {
  const { data: accountKey } = useQuery<string>({
    queryKey: ["account-key"],
    queryFn: () => AmsApiService.getAccountKey(),
  })

  const mappingEntries = Object.entries(config.attributeMappings || {})

  const items = [
    { key: "issuerUrl", label: "Issuer URL", children: config.issuerUrl },
    { key: "authorizeUrl", label: "Authorize URL", children: config.authorizeUrl },
    { key: "tokenUrl", label: "Token URL", children: config.tokenUrl },
    { key: "jwksUri", label: "JWKS URI", children: config.jwksUri },
    { key: "clientSecret", label: "Client Secret", children: config.clientSecret ?? "-" },
    { key: "userInfoUrl", label: "User Info URL", children: config.userInfoUrl ?? "-" },
    {
      key: "callbackUrls",
      label: "Callback URLs",
      children: (
        <div className="idp-tags-list">
          {config.callbackUrls.map((url) => (
            <Tag key={url}>{url}</Tag>
          ))}
        </div>
      ),
    },
    {
      key: "logoutUrls",
      label: "Logout URLs",
      children:
        config.logoutUrls.length > 0 ? (
          <div className="idp-tags-list">
            {config.logoutUrls.map((url) => (
              <Tag key={url}>{url}</Tag>
            ))}
          </div>
        ) : (
          "-"
        ),
    },
    {
      key: "scopes",
      label: "Scopes",
      children: (
        <div className="idp-tags-list">
          {config.scopes.map((scope) => (
            <Tag key={scope} color="blue">
              {scope}
            </Tag>
          ))}
        </div>
      ),
    },
    ...(mappingEntries.length > 0
      ? [
          {
            key: "attributeMappings",
            label: "Attribute Mappings",
            children: <AttributeMappingsTableView mappings={config.attributeMappings} />,
          },
        ]
      : []),
  ]

  const codeSnippet = buildViewerWidgetSnippet(accountKey ?? "YOUR_ACCOUNT_KEY")

  return (
    <div className="idp-details-view">
      <IdpSetupInstructions />
      <Descriptions column={1} bordered size="small" items={items} />
      <div className="idp-code-snippet-section">
        <Paragraph>Now you can use doctor's viewer widget on your page:</Paragraph>
        <CodeBlock language="html" code={codeSnippet} />
      </div>
    </div>
  )
}

export default IdpDetailsView
