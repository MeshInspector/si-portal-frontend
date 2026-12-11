import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Button, Card, Col, Form, Popconfirm, Row, Spin, Typography } from "antd"
import { useEffect, useState } from "react"

import "./styles.css"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { AmsApiService } from "../../services"
import type { ExternalIdpRequest, ExternalIdpResponse } from "../../types/external-idp.ts"
import IdpDetailsView from "./IdpDetailsView"
import type { AttributeMappingEntry, IdpFormValues } from "./IdpForm"
import IdpForm from "./IdpForm"
import ViewerWidgetGuide from "./ViewerWidgetGuide"

const { Title, Paragraph } = Typography

const REQUIRED_SI_ATTRIBUTES = ["email", "preferred_username", "profile", "username"]

const mappingsToList = (mappings: Record<string, string>): AttributeMappingEntry[] => {
  const required = REQUIRED_SI_ATTRIBUTES.map((siAttr) => ({
    key: mappings[siAttr] || "",
    value: siAttr,
  }))
  const optional = Object.entries(mappings)
    .filter(([siAttr]) => !REQUIRED_SI_ATTRIBUTES.includes(siAttr))
    .map(([value, key]) => ({ key, value }))
  return [...required, ...optional]
}

const listToMappings = (list?: AttributeMappingEntry[]): Record<string, string> => {
  if (!list || list.length === 0) return {}
  const result: Record<string, string> = {}
  for (const { key, value } of list) {
    if (key && value) result[value] = key
  }
  return result
}

const DEFAULT_SCOPES = ["openid", "email", "profile"]

const DEFAULT_ATTRIBUTE_MAPPINGS: AttributeMappingEntry[] = [
  { key: "email", value: "email" },
  { key: "preferred_username", value: "preferred_username" },
  { key: "profile", value: "profile" },
  { key: "sub", value: "username" },
]

const QUERY_KEY = ["external-idp"]

const IdpConfigurationPage = () => {
  const { notification } = useNotifications()
  const queryClient = useQueryClient()
  const [isFormVisible, setIsFormVisible] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [form] = Form.useForm<IdpFormValues>()

  const {
    data: idpConfig,
    isLoading,
    error,
  } = useQuery<ExternalIdpResponse | null>({
    queryKey: QUERY_KEY,
    queryFn: () => AmsApiService.getExternalIdp(),
  })

  const createMutation = useMutation({
    mutationFn: (request: ExternalIdpRequest) => AmsApiService.createExternalIdp(request),
    onSuccess: () => {
      notification.success("External IdP created successfully")
      queryClient.refetchQueries({ queryKey: QUERY_KEY })
      setIsFormVisible(false)
      form.resetFields()
    },
    onError: (err) => {
      notification.error(err, "Failed to create External IdP")
    },
  })

  const updateMutation = useMutation({
    mutationFn: (request: ExternalIdpRequest) => AmsApiService.updateExternalIdp(request),
    onSuccess: () => {
      notification.success("External IdP updated successfully")
      queryClient.refetchQueries({ queryKey: QUERY_KEY })
      setIsFormVisible(false)
      setIsEditing(false)
      form.resetFields()
    },
    onError: (err) => {
      notification.error(err, "Failed to update External IdP")
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => AmsApiService.deleteExternalIdp(),
    onSuccess: () => {
      notification.success("External IdP deleted successfully")
      queryClient.refetchQueries({ queryKey: QUERY_KEY })
    },
    onError: (err) => {
      notification.error(err, "Failed to delete External IdP")
    },
  })

  useEffect(() => {
    if (error) {
      notification.error(error, "Failed to load IdP configuration")
    }
  }, [error, notification])

  const handleSubmit = (values: IdpFormValues) => {
    const { attributeMappingsList, callbackUrl, logoutUrl, ...restValues } = values
    const request: ExternalIdpRequest = {
      ...restValues,
      callbackUrls: [callbackUrl.trim()],
      logoutUrls: logoutUrl?.trim() ? [logoutUrl.trim()] : [],
      attributeMappings: listToMappings(attributeMappingsList),
    }
    if (isEditing) {
      updateMutation.mutate(request)
    } else {
      createMutation.mutate(request)
    }
  }

  const handleEdit = () => {
    if (!idpConfig) return
    form.setFieldsValue({
      issuerUrl: idpConfig.issuerUrl,
      authorizeUrl: idpConfig.authorizeUrl,
      tokenUrl: idpConfig.tokenUrl,
      jwksUri: idpConfig.jwksUri,
      clientId: idpConfig.clientId,
      clientSecret: idpConfig.clientSecret ?? undefined,
      userInfoUrl: idpConfig.userInfoUrl ?? undefined,
      callbackUrl: idpConfig.callbackUrls[0],
      logoutUrl: idpConfig.logoutUrls[0],
      scopes: idpConfig.scopes,
      attributeMappingsList: mappingsToList(idpConfig.attributeMappings || {}),
    })
    setIsEditing(true)
    setIsFormVisible(true)
  }

  const handleCancel = () => {
    setIsFormVisible(false)
    setIsEditing(false)
    form.resetFields()
  }

  const handleSetup = () => {
    form.setFieldsValue({
      scopes: DEFAULT_SCOPES,
      attributeMappingsList: DEFAULT_ATTRIBUTE_MAPPINGS,
    })
    setIsEditing(false)
    setIsFormVisible(true)
  }

  const isMutating = createMutation.isPending || updateMutation.isPending

  if (isLoading) {
    return (
      <>
        <Card className="idp-configuration-card page-card">
          <Row justify="center" align="middle" style={{ padding: 40 }}>
            <Spin size="large" />
          </Row>
        </Card>
      </>
    )
  }

  return (
    <>
      <Card
        classNames={{ root: "idp-configuration-card page-card", body: "page-card-body" }}
        title={
          <Row justify="start" align="middle">
            <Col flex="none" xs={0} sm={12} className="page-title-container">
              <Title level={3} className="page-title">
                Login Configuration
              </Title>
            </Col>
          </Row>
        }
        extra={
          idpConfig && !isFormVisible ? (
            <div className="idp-view-actions">
              <Button type="primary" icon={<EditOutlined />} onClick={handleEdit}>
                Edit
              </Button>
              <Popconfirm
                title="Delete External IdP"
                description="Are you sure you want to delete this configuration?"
                onConfirm={() => deleteMutation.mutate()}
                okText="Delete"
                cancelText="Cancel"
                okButtonProps={{ danger: true, loading: deleteMutation.isPending }}
              >
                <Button danger icon={<DeleteOutlined />}>
                  Delete
                </Button>
              </Popconfirm>
            </div>
          ) : null
        }
      >
        {!idpConfig && !isFormVisible && <NotConfiguredView onSetup={handleSetup} />}
        {isFormVisible && (
          <IdpForm form={form} onSubmit={handleSubmit} onCancel={handleCancel} isLoading={isMutating} />
        )}
        {idpConfig && !isFormVisible && <IdpDetailsView config={idpConfig} />}
      </Card>
    </>
  )
}

const NotConfiguredView = ({ onSetup }: { onSetup: () => void }) => (
  <div className="idp-not-configured">
    <Paragraph className="idp-not-configured-text">
      {
        "You can configure an External Identity Provider (OpenID Connect).\nCurrently, this feature is supported only for the Embedded Doctor Viewer.\n\nYou will need to provide specific parameters from your Identity Provider configuration.\nPlease make sure you have administrative access to your Identity Provider before proceeding."
      }
    </Paragraph>
    <Button type="primary" icon={<PlusOutlined />} onClick={onSetup}>
      Setup External IdP
    </Button>
    <ViewerWidgetGuide />
  </div>
)

export default IdpConfigurationPage
