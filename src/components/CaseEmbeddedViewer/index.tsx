import { ArrowUpOutlined } from "@ant-design/icons"
import { useQuery } from "@tanstack/react-query"
import { Alert, Spin, Typography } from "antd"
import type React from "react"
import { useEffect, useRef } from "react"

import "./styles.css"
import { cognitoUserPoolsTokenProvider } from "aws-amplify/auth/cognito"

import { isKeycloak } from "../../auth/provider.ts"
import { getUserManager } from "../../auth/user-manager.ts"
import { CmsApiService } from "../../services"

const { Title } = Typography

// The frame gets the portal's tokens, so whatever domain an account record names, only our own viewers may receive them
const isOwnViewer = (url: string) => {
  try {
    const { protocol, hostname } = new URL(url)
    return protocol === "https:" && hostname.endsWith(".smileinspector.io")
  } catch {
    return false
  }
}

const loadViewerTokens = async () => {
  if (isKeycloak) {
    const user = await getUserManager().getUser()
    if (!user) return null
    return {
      accessToken: user.access_token,
      refreshToken: user.refresh_token,
      idToken: user.id_token,
      clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID,
    }
  }
  await cognitoUserPoolsTokenProvider.getTokens()
  const tokens = await cognitoUserPoolsTokenProvider.authTokenStore.loadTokens()
  if (!tokens?.refreshToken) return null
  return {
    accessToken: tokens.accessToken.toString(),
    refreshToken: tokens.refreshToken,
    idToken: tokens.idToken?.toString(),
    clientId: import.meta.env.VITE_COGNITO_USER_POOL_CLIENT_ID,
  }
}

interface CaseEmbeddedViewerProps {
  caseCode: string
}

const CaseEmbeddedViewer: React.FC<CaseEmbeddedViewerProps> = ({ caseCode }) => {
  const frameRef = useRef<HTMLIFrameElement>(null)
  const { data: links, isLoading } = useQuery({
    queryKey: ["case-application-links", caseCode],
    queryFn: () => CmsApiService.getCaseApplicationLinks(caseCode),
    enabled: !!caseCode,
  })

  const tabUrl = links?.viewerLink
  // The embedded build of the viewer takes the portal's own tokens over postMessage, as the SDK does,
  // because the viewer cannot show its own sign-in inside a frame
  const embeddedUrl = links?.embeddedViewerLink
  const frameUrl = embeddedUrl && isOwnViewer(embeddedUrl) ? embeddedUrl : undefined
  const viewerOrigin = frameUrl ? new URL(frameUrl).origin : null

  useEffect(() => {
    const frame = frameRef.current
    if (!viewerOrigin || !frame) return

    const onMessage = async (event: MessageEvent) => {
      if (!frame.contentWindow || event.source !== frame.contentWindow || event.origin !== viewerOrigin) return
      if (event.data?.type !== "embedded-viewer:initialized") return
      const tokens = await loadViewerTokens()
      if (!tokens) return
      frame.contentWindow.postMessage({ type: "embedded-viewer:authentication", payload: tokens }, viewerOrigin)
    }
    window.addEventListener("message", onMessage)
    return () => window.removeEventListener("message", onMessage)
  }, [viewerOrigin])

  return (
    <div className="case-embedded-viewer">
      <div className="case-embedded-viewer-header">
        <Title className="page-card-title" level={3}>
          Doctor Viewer
        </Title>
        {tabUrl && (
          <a className="case-header-link" href={tabUrl} target="_blank" rel="noreferrer">
            Open in new tab
            <ArrowUpOutlined rotate={45} />
          </a>
        )}
      </div>
      {/* The viewer is multithreaded WASM: without COOP/COEP on the portal page it cannot start */}
      {!window.crossOriginIsolated && (
        <Alert
          type="warning"
          showIcon
          title="This page is not cross-origin isolated, so the viewer may fail to start. Open it in a new tab instead."
        />
      )}
      {isLoading ? (
        <Spin className="case-embedded-viewer-spin" />
      ) : frameUrl ? (
        <iframe
          ref={frameRef}
          className="case-embedded-viewer-frame"
          title="Doctor Viewer"
          src={frameUrl}
          allow="cross-origin-isolated; fullscreen; clipboard-read; clipboard-write"
        />
      ) : (
        <Alert
          type="error"
          showIcon
          title="The doctor viewer of this account cannot be embedded, open it in a new tab"
        />
      )}
    </div>
  )
}

export default CaseEmbeddedViewer
