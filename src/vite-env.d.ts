/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string
  readonly VITE_UMS_API_URL?: string
  readonly VITE_CMS_API_URL?: string
  readonly VITE_AMS_API_URL?: string
  readonly VITE_TOKEN_API_URL?: string
  readonly VITE_WEBHOOK_API_URL?: string
  readonly VITE_WORKFLOW_JOBS_API_URL?: string
  readonly VITE_COGNITO_USER_POOL_ID: string
  readonly VITE_COGNITO_USER_POOL_CLIENT_ID: string
  readonly VITE_UPPER_DOMAIN_NAME: string
  readonly VITE_LOGIN_PAGE_URL: string
  readonly VITE_VIEWER_WIDGET_URL: string
  readonly VITE_BROWSER_API_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
