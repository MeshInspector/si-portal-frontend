import { useQuery } from "@tanstack/react-query"
import { Alert, Typography } from "antd"
import type React from "react"
import { useEffect, useRef, useState } from "react"

import "../CaseEmbeddedViewer/styles.css"
import { AmsApiService, CmsApiService } from "../../services"
import type { Case } from "../../types/case.ts"

const { Title } = Typography

const WIDGET_URL = import.meta.env.VITE_VIEWER_WIDGET_URL
const BROWSER_API_URL = import.meta.env.VITE_BROWSER_API_URL

interface ViewerWidget {
  destroy: () => void
}

type ViewerWidgetConstructor = new (config: Record<string, unknown>) => ViewerWidget

declare global {
  interface Window {
    SIViewerWidget?: { SIViewerWidget: ViewerWidgetConstructor }
  }
}

let widgetScript: Promise<ViewerWidgetConstructor> | null = null

const loadWidget = () => {
  widgetScript ??= new Promise((resolve, reject) => {
    const script = document.createElement("script")
    script.src = WIDGET_URL
    script.onload = () =>
      window.SIViewerWidget ? resolve(window.SIViewerWidget.SIViewerWidget) : reject(new Error("Widget did not load"))
    script.onerror = () => {
      widgetScript = null
      reject(new Error(`Failed to load ${WIDGET_URL}`))
    }
    document.head.append(script)
  })
  return widgetScript
}

interface CaseClientViewerProps {
  caseCode: string
}

const CaseClientViewer: React.FC<CaseClientViewerProps> = ({ caseCode }) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [widgetError, setWidgetError] = useState<string | null>(null)

  const { data: caseData } = useQuery<Case>({
    queryKey: ["case", caseCode],
    queryFn: () => CmsApiService.getCase(caseCode),
    enabled: !!caseCode,
  })
  const accountUid = caseData?.accountUid ?? undefined

  const { data: accountKey, error: keyError } = useQuery({
    queryKey: ["account-key", accountUid],
    queryFn: () => AmsApiService.getAccountKey(accountUid),
    enabled: !!accountUid,
    retry: false,
  })

  useEffect(() => {
    const container = containerRef.current
    if (!accountKey || !container) return
    let widget: ViewerWidget | null = null
    let cancelled = false
    setWidgetError(null)
    loadWidget()
      .then((Widget) => {
        if (cancelled) return
        widget = new Widget({
          accountKey,
          caseCode,
          apiEndpoint: BROWSER_API_URL,
          container,
          width: "100%",
          height: "100%",
          // A separate storage per account, so the client's tokens never mix with another account's
          tokenStorageKey: `si_viewer_tokens:${accountKey}`,
        })
      })
      .catch((error: Error) => setWidgetError(error.message))
    return () => {
      cancelled = true
      widget?.destroy()
    }
  }, [accountKey, caseCode])

  return (
    <div className="case-embedded-viewer">
      <div className="case-embedded-viewer-header">
        <Title className="page-card-title" level={3}>
          Doctor Viewer as client
        </Title>
      </div>
      <Alert
        type="info"
        showIcon
        title="Opened through the account's embedding setup, as on the client's page. With a system user, actions in the viewer are made on its behalf."
      />
      {keyError && <Alert type="error" showIcon title={`This account has no embedding setup: ${keyError.message}`} />}
      {widgetError && <Alert type="error" showIcon title={widgetError} />}
      <div ref={containerRef} className="case-embedded-viewer-frame" />
    </div>
  )
}

export default CaseClientViewer
