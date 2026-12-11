import { CheckOutlined, CloseOutlined, EditOutlined } from "@ant-design/icons"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { App as AntApp, Button, Card, Col, Input, Row, Skeleton, Tag, Tooltip, Typography } from "antd"
import { useEffect, useState } from "react"

import { useAccessControl } from "../../hooks/use-access-control.hook.ts"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { AmsApiService, UmsApiService } from "../../services"
import type { Account, AccountRegion, UpdateAccountRegionsRequest } from "../../types/account.ts"
import { formatFullName } from "../../utils/format-value.util.ts"

const { Title, Text } = Typography

const OrganizationInfoCard = () => {
  const { canManageAccount, canManageRegions } = useAccessControl()
  const { notification } = useNotifications()
  const { modal } = AntApp.useApp()
  const queryClient = useQueryClient()
  const [isEditingName, setIsEditingName] = useState(false)
  const [nameValue, setNameValue] = useState("")

  const {
    data: account,
    isLoading: isAccountLoading,
    error: accountError,
  } = useQuery<Account>({
    queryKey: ["account-current"],
    queryFn: () => UmsApiService.getAccountCurrent(),
  })

  const ownerUid = account?.ownerUid ?? null
  const { data: owner, error: ownerError } = useQuery({
    queryKey: ["user", ownerUid],
    queryFn: () => UmsApiService.getUser(ownerUid as string),
    enabled: Boolean(ownerUid),
  })

  const updateAccountMutation = useMutation({
    mutationFn: (accountName: string) => UmsApiService.updateAccount({ accountName }),
    onSuccess: () => {
      notification.success("Organization name updated")
      queryClient.invalidateQueries({ queryKey: ["account-current"] })
      setIsEditingName(false)
    },
    onError: (err) => {
      notification.error(err as Error, "Failed to update organization name")
    },
  })

  const { data: accountRegions, isLoading: isRegionsLoading } = useQuery({
    queryKey: ["account-regions"],
    queryFn: () => AmsApiService.getAccountRegions(),
    enabled: canManageRegions,
  })

  const updateRegionsMutation = useMutation({
    mutationFn: (request: UpdateAccountRegionsRequest) => AmsApiService.updateAccountRegions(request),
    onSuccess: () => {
      notification.success("Regions updated")
      queryClient.invalidateQueries({ queryKey: ["account-regions"] })
    },
    onError: (err) => {
      notification.error(err as Error, "Failed to update regions")
    },
  })

  useEffect(() => {
    if (accountError) notification.error(accountError as Error, "Failed to load organization data")
  }, [accountError, notification])
  useEffect(() => {
    if (ownerError) notification.error(ownerError as Error, "Failed to load owner details")
  }, [ownerError, notification])

  const startEditName = () => {
    setNameValue(account?.accountName ?? "")
    setIsEditingName(true)
  }

  const cancelEditName = () => setIsEditingName(false)

  const submitName = () => {
    const next = nameValue.trim()
    if (!next || next === account?.accountName) {
      setIsEditingName(false)
      return
    }
    updateAccountMutation.mutate(next)
  }

  const regions = accountRegions?.regions ?? []
  const enabledRegionCodes = regions.filter((r) => r.isEnabled).map((r) => r.region)
  const currentDefaultRegion = accountRegions?.defaultRegion ?? ""
  const defaultRegionName = regions.find((r) => r.isDefault)?.name ?? currentDefaultRegion

  const updateRegions = (request: UpdateAccountRegionsRequest) =>
    new Promise<void>((resolve, reject) =>
      updateRegionsMutation.mutate(request, {
        onSuccess: () => resolve(),
        onError: reject,
      }),
    )

  const confirmEnableRegion = (region: AccountRegion) =>
    modal.confirm({
      title: `Enable ${region.name} region?`,
      content: `Users of your organization will choose between ${region.name} and the other enabled regions when creating a case. ${defaultRegionName} stays preselected. Existing cases keep their current region and their files are not moved; to move them, contact your administrator.`,
      okText: `Enable ${region.name}`,
      cancelText: "Cancel",
      onOk: () =>
        updateRegions({
          defaultRegion: currentDefaultRegion,
          enabledRegions: [...enabledRegionCodes, region.region],
        }),
    })

  const confirmDisableRegion = (region: AccountRegion) =>
    modal.confirm({
      title: `Disable ${region.name} region?`,
      content: `New cases can no longer be stored in ${region.name}. Existing cases in ${region.name} stay there and remain available.`,
      okText: `Disable ${region.name}`,
      okButtonProps: { danger: true },
      cancelText: "Cancel",
      onOk: () =>
        updateRegions({
          defaultRegion: currentDefaultRegion,
          enabledRegions: enabledRegionCodes.filter((code) => code !== region.region),
        }),
    })

  const confirmMakeDefaultRegion = (region: AccountRegion) =>
    modal.confirm({
      title: `Make ${region.name} the default region?`,
      content: `New cases will be stored in ${region.name} unless the user picks another enabled region. Existing cases are not moved.`,
      okText: `Make ${region.name} default`,
      cancelText: "Cancel",
      onOk: () =>
        updateRegions({
          defaultRegion: region.region,
          enabledRegions: enabledRegionCodes,
        }),
    })

  const renderRegionStatus = (region: AccountRegion) => {
    if (region.isDefault) return <Tag color="blue">Default</Tag>
    if (region.isEnabled) return <Tag color="green">Enabled</Tag>
    return <Tag>Disabled</Tag>
  }

  const renderRegionActions = (region: AccountRegion) => {
    if (region.isDefault) return null
    if (!region.isEnabled) {
      return (
        <Button size="small" onClick={() => confirmEnableRegion(region)} disabled={updateRegionsMutation.isPending}>
          Enable {region.name} region
        </Button>
      )
    }
    return (
      <>
        <Button
          size="small"
          onClick={() => confirmMakeDefaultRegion(region)}
          disabled={updateRegionsMutation.isPending}
        >
          Make default
        </Button>
        <Button
          size="small"
          danger
          onClick={() => confirmDisableRegion(region)}
          disabled={updateRegionsMutation.isPending}
        >
          Disable
        </Button>
      </>
    )
  }

  const ownerFullName = formatFullName(owner?.firstName, owner?.lastName)
  const ownerLabel = owner?.email || ownerFullName ? [ownerFullName, owner?.email].filter(Boolean).join(" - ") : "-"

  return (
    <Card
      classNames={{
        root: "organization-info-card page-card",
        body: "page-card-body",
      }}
      title={
        <Row justify="start" align="middle">
          <Col flex="none" className="page-title-container">
            <Title level={3} className="page-title">
              Organization Info
            </Title>
          </Col>
        </Row>
      }
    >
      {isAccountLoading ? (
        <Skeleton active paragraph={{ rows: 2 }} />
      ) : (
        <Row gutter={[32, 24]}>
          <Col xs={24} md={12}>
            <div className="organization-info-fields">
              <div className="organization-info-field">
                <Text type="secondary">Organization Name</Text>
                <div className="organization-info-name">
                  {isEditingName ? (
                    <div className="organization-info-name-edit">
                      <Input
                        value={nameValue}
                        onChange={(event) => setNameValue(event.target.value)}
                        onPressEnter={submitName}
                        onKeyDown={(event) => {
                          if (event.key === "Escape") cancelEditName()
                        }}
                        maxLength={255}
                        disabled={updateAccountMutation.isPending}
                        aria-label="Organization name"
                        autoFocus
                      />
                      <Tooltip title="Save">
                        <Button
                          type="primary"
                          icon={<CheckOutlined />}
                          onClick={submitName}
                          loading={updateAccountMutation.isPending}
                          disabled={!nameValue.trim()}
                          aria-label="Save organization name"
                        />
                      </Tooltip>
                      <Tooltip title="Cancel">
                        <Button
                          icon={<CloseOutlined />}
                          onClick={cancelEditName}
                          disabled={updateAccountMutation.isPending}
                          aria-label="Cancel editing"
                        />
                      </Tooltip>
                    </div>
                  ) : (
                    <div className="organization-info-name-read">
                      <Text
                        strong
                        className="organization-info-name-value"
                        ellipsis={{ tooltip: account?.accountName }}
                      >
                        {account?.accountName ?? "-"}
                      </Text>
                      {canManageAccount && (
                        <Tooltip title="Edit organization name">
                          <Button
                            type="text"
                            size="small"
                            icon={<EditOutlined />}
                            onClick={startEditName}
                            aria-label="Edit organization name"
                          />
                        </Tooltip>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="organization-info-field">
                <Text type="secondary">{account?.parentAccountUid ? "Created by" : "Owner"}</Text>
                <Text>{ownerLabel}</Text>
              </div>
            </div>
          </Col>
          {canManageRegions && (
            <Col xs={24} md={12} className="organization-regions-col">
              <div className="organization-info-fields">
                <Text type="secondary">Case Storage Regions</Text>
                {isRegionsLoading ? (
                  <Skeleton active title={false} paragraph={{ rows: 2 }} />
                ) : (
                  <div className="organization-regions-list">
                    {regions.map((region) => (
                      <div key={region.region} className="organization-region-row">
                        <div className="organization-region-name">
                          <Text strong={region.isEnabled} type={region.isEnabled ? undefined : "secondary"}>
                            {region.name}
                          </Text>
                          {renderRegionStatus(region)}
                        </div>
                        <div className="organization-region-actions">{renderRegionActions(region)}</div>
                      </div>
                    ))}
                  </div>
                )}
                <Text type="secondary" className="organization-regions-hint">
                  New cases are stored in the default region. When more than one region is enabled, users choose the
                  region when creating a case. Existing cases are never moved between regions.
                </Text>
              </div>
            </Col>
          )}
        </Row>
      )}
    </Card>
  )
}

export default OrganizationInfoCard
