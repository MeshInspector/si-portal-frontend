import type { CustomTagProps } from "@rc-component/select/es/BaseSelect"
import { Button, Form, Input, Select, Tag } from "antd"

import type { ExternalIdpRequest } from "../../types/external-idp.ts"
import AttributeMappingsTableEdit from "./AttributeMappingsTableEdit"
import IdpSetupInstructions from "./IdpSetupInstructions"

export interface AttributeMappingEntry {
  key: string
  value: string
}

export interface IdpFormValues extends Omit<ExternalIdpRequest, "attributeMappings" | "callbackUrls" | "logoutUrls"> {
  callbackUrl: string
  logoutUrl?: string
  attributeMappingsList?: AttributeMappingEntry[]
}

const DEFAULT_SCOPES = ["openid", "profile", "email"]

const scopeTagRender = ({ label, value, closable, onClose }: CustomTagProps) => {
  const isDefault = DEFAULT_SCOPES.includes(value as string)
  return (
    <Tag closable={closable && !isDefault} onClose={onClose} style={{ marginInlineEnd: 4 }}>
      {label}
    </Tag>
  )
}

interface IdpFormProps {
  form: ReturnType<typeof Form.useForm<IdpFormValues>>[0]
  onSubmit: (values: IdpFormValues) => void
  onCancel: () => void
  isLoading: boolean
}

function mergeScopes(defaults: string[], values: string[]): string[] {
  return [...new Set(defaults.concat(values))]
}

const IdpForm = ({ form, onSubmit, onCancel, isLoading }: IdpFormProps) => (
  <Form form={form} layout="vertical" onFinish={onSubmit} className="idp-form" disabled={isLoading}>
    <IdpSetupInstructions />
    <Form.Item label="Issuer URL" name="issuerUrl" rules={[{ required: true, message: "Issuer URL is required" }]}>
      <Input placeholder="e.g. https://YOUR-IDP-DOMAIN/realms/smileinspector-realm" />
    </Form.Item>

    <Form.Item
      label="Authorize URL"
      name="authorizeUrl"
      rules={[{ required: true, message: "Authorize URL is required" }]}
    >
      <Input placeholder="e.g. https://YOUR-IDP-DOMAIN/realms/smileinspector-realm/protocol/openid-connect/auth" />
    </Form.Item>

    <Form.Item label="Token URL" name="tokenUrl" rules={[{ required: true, message: "Token URL is required" }]}>
      <Input placeholder="e.g. https://YOUR-IDP-DOMAIN/realms/smileinspector-realm/protocol/openid-connect/token" />
    </Form.Item>

    <Form.Item label="JWKS URI" name="jwksUri" rules={[{ required: true, message: "JWKS URI is required" }]}>
      <Input placeholder="e.g. https://YOUR-IDP-DOMAIN/realms/smileinspector-realm/protocol/openid-connect/certs" />
    </Form.Item>

    <Form.Item label="Client ID" name="clientId" rules={[{ required: true, message: "Client ID is required" }]}>
      <Input placeholder="e.g. smileinspector-realm" />
    </Form.Item>

    <Form.Item label="Client Secret" name="clientSecret">
      <Input placeholder="Enter client secret" />
    </Form.Item>

    <Form.Item label="User Info URL" name="userInfoUrl">
      <Input placeholder="e.g. https://YOUR-IDP-DOMAIN/realms/smileinspector-realm/protocol/openid-connect/userinfo" />
    </Form.Item>

    <Form.Item
      label="Callback URL"
      name="callbackUrl"
      rules={[
        { required: true, message: "Callback URL is required" },
        { type: "url", message: "Callback URL must be a valid URL" },
      ]}
    >
      <Input placeholder="e.g. https://YOUR-VIEWER-DOMAIN/callback" />
    </Form.Item>

    <Form.Item label="Logout URL" name="logoutUrl" rules={[{ type: "url", message: "Logout URL must be a valid URL" }]}>
      <Input placeholder="e.g. https://YOUR-VIEWER-DOMAIN/logout" />
    </Form.Item>

    <Form.Item label="Scopes" name="scopes" initialValue={DEFAULT_SCOPES}>
      <Select
        mode="tags"
        placeholder="Enter scopes"
        tokenSeparators={[",", " "]}
        tagRender={scopeTagRender}
        onChange={(values: string[]) => {
          const merged = mergeScopes(DEFAULT_SCOPES, values)
          form.setFieldValue("scopes", merged)
        }}
      />
    </Form.Item>

    <AttributeMappingsTableEdit />

    <div className="idp-form-actions">
      <Button onClick={onCancel}>Cancel</Button>
      <Button type="primary" htmlType="submit" loading={isLoading}>
        Save
      </Button>
    </div>
  </Form>
)

export default IdpForm
