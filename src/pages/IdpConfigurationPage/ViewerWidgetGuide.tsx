import { Collapse, Typography } from "antd"

import CodeBlock from "../../components/CodeBlock"
import { buildViewerWidgetSnippet } from "./viewer-widget-snippet.ts"

const { Paragraph, Text } = Typography

const ACCOUNT_KEY_PLACEHOLDER = "[YOUR_ACCOUNT_KEY]"

const guideBody = (
  <div className="idp-widget-guide">
    <Paragraph type="secondary">
      Once the External IdP is configured, embed the doctor's viewer widget on your page. Replace{" "}
      <Text code>{ACCOUNT_KEY_PLACEHOLDER}</Text> with your SmileInspector account key — it becomes available on this
      page after the setup is complete.
    </Paragraph>
    <CodeBlock language="html" code={buildViewerWidgetSnippet(ACCOUNT_KEY_PLACEHOLDER)} />
  </div>
)

const ViewerWidgetGuide = () => (
  <Collapse
    ghost
    className="idp-widget-guide-collapse"
    items={[
      {
        key: "viewer-widget",
        label: (
          <span className="idp-widget-guide-label">
            <Text strong>How to embed the doctor's viewer widget</Text>
            <Text type="secondary">Add the widget to your page and sign doctors in through your IdP</Text>
          </span>
        ),
        children: guideBody,
      },
    ]}
  />
)

export default ViewerWidgetGuide
