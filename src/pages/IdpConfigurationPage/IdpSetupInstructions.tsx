import { Alert, Typography } from "antd"

const { Paragraph } = Typography

const IDP_SETUP_INSTRUCTIONS = `Configure an OpenID Connect (OIDC) Web Application in your Identity Provider using the standard redirect-based Authorization Code Flow as a public client (no client secret). This is the standard OpenID Connect login flow where users are redirected to your IdP to sign in and then redirected back to SmileInspector. Request the scopes openid, email, and profile.

Add this redirect URI exactly as shown:
${import.meta.env.VITE_COGNITO_DOMAIN}/oauth2/idpresponse

Provide the following OIDC endpoints: Issuer URL, Authorization Endpoint, Token Endpoint, and JWKS URI.

ID tokens (or UserInfo response) must include sub, email, and preferred_username. All endpoints must be HTTPS and publicly reachable.`

const IdpSetupInstructions = () => (
  <Alert
    type="info"
    showIcon
    title="What you need to configure on your Identity Provider side"
    description={
      <Paragraph
        className="idp-instructions-text"
        ellipsis={{
          rows: 2,
          expandable: "collapsible",
          symbol: (expanded: boolean) => (expanded ? "Show less" : "Show more"),
        }}
      >
        {IDP_SETUP_INSTRUCTIONS}
      </Paragraph>
    }
    className="idp-instructions-alert"
  />
)

export default IdpSetupInstructions
