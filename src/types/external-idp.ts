export interface ExternalIdpRequest {
  issuerUrl: string
  authorizeUrl: string
  tokenUrl: string
  jwksUri: string
  clientId: string
  clientSecret?: string
  userInfoUrl?: string
  callbackUrls: string[]
  logoutUrls?: string[]
  scopes?: string[]
  attributeMappings?: Record<string, string>
}

export interface ExternalIdpResponse {
  accountUid: string
  clientId: string
  clientSecret: string | null | undefined
  userInfoUrl: string | null | undefined
  identityProvider: string
  issuerUrl: string
  authorizeUrl: string
  tokenUrl: string
  jwksUri: string
  callbackUrls: string[]
  logoutUrls: string[]
  scopes: string[]
  attributeMappings: Record<string, string>
}
