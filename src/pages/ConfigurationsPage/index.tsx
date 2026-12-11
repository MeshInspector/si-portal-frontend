import { PlusOutlined, SendOutlined } from "@ant-design/icons"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { Button, Card, Col, Row, Tabs, Typography } from "antd"
import { useState } from "react"

import "./styles.css"
import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { PERMISSION_CODES } from "../../types/auth.ts"
import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from "../../types/constants.ts"
import ConfigurationFilters, { type FilterPatch, type TabKey } from "./ConfigurationFilters.tsx"
import ConfigurationsListTab from "./ConfigurationsListTab.tsx"
import EffectiveTab from "./EffectiveTab.tsx"
import PresetsTab from "./PresetsTab.tsx"
import RequestEffectiveModal from "./RequestEffectiveModal.tsx"

const { Title } = Typography

const ConfigurationsPage = () => {
  const navigate = useNavigate()
  const {
    tab: urlTab,
    scope: urlScope,
    size: urlSize,
    searchTerm: urlSearchTerm,
    sort,
    showAll: urlShowAll,
    accountUid: urlAccountUid,
    userUid: urlUserUid,
    versionMin: urlVersionMin,
    versionMax: urlVersionMax,
    strategy: urlStrategy,
    targetAccountUid: urlTargetAccountUid,
    targetUserUid: urlTargetUserUid,
  } = useSearch({
    from: "/configurations/",
  })
  const { hasPermission, hasPermissions } = useUserPermissions()

  const isRootAdmin = hasPermission(PERMISSION_CODES.ROOT_ADMIN)
  const canManageAccount = hasPermissions(PERMISSION_CODES.ROOT_ADMIN, PERMISSION_CODES.ACCOUNT_ADMIN)

  const size = urlSize || DEFAULT_PAGE_SIZE
  const searchTerm = urlSearchTerm || ""
  const showAll = urlShowAll === true

  const defaultTab: TabKey = "presets"

  const canAccessTab: Record<TabKey, boolean> = {
    presets: canManageAccount,
    configurations: canManageAccount,
    effective: canManageAccount,
  }
  const resolvedTab: TabKey = urlTab && canAccessTab[urlTab] ? urlTab : defaultTab

  const isScopedTab = resolvedTab !== "effective"

  type NavValue = string | number | boolean | undefined
  const buildParams = (overrides: Record<string, NavValue> = {}) => {
    const base: Record<string, NavValue> = { tab: resolvedTab, page: DEFAULT_PAGE, size }
    if (searchTerm) base.searchTerm = searchTerm
    if (sort) base.sort = sort
    if (showAll) base.showAll = true
    if (isScopedTab && urlScope) base.scope = urlScope
    if (isScopedTab && urlAccountUid) base.accountUid = urlAccountUid
    if (isScopedTab && urlUserUid) base.userUid = urlUserUid
    if (!isScopedTab && urlTargetAccountUid) base.targetAccountUid = urlTargetAccountUid
    if (!isScopedTab && urlTargetUserUid) base.targetUserUid = urlTargetUserUid
    if (resolvedTab === "effective" && urlStrategy) base.strategy = urlStrategy
    if (urlVersionMin) base.versionMin = urlVersionMin
    if (urlVersionMax) base.versionMax = urlVersionMax
    const merged = { ...base, ...overrides }
    return Object.fromEntries(Object.entries(merged).filter(([, v]) => v !== undefined)) as Record<
      string,
      string | number | boolean
    >
  }

  const handleFilterChange = (patch: FilterPatch) => {
    navigate({ to: "/configurations", search: buildParams(patch) })
  }

  // Search, version and the widen toggle ask the same question on every tab, so they survive the
  // move. Scope, format and the target uids do not: they either belong to one tab or change meaning.
  const handleTabChange = (key: string) => {
    navigate({
      to: "/configurations",
      search: Object.fromEntries(
        Object.entries({
          tab: key as TabKey,
          size,
          searchTerm: searchTerm || undefined,
          versionMin: urlVersionMin,
          versionMax: urlVersionMax,
          showAll: showAll || undefined,
        }).filter(([, value]) => value !== undefined),
      ),
    })
  }

  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false)

  const headerAction =
    resolvedTab === "presets" ? (
      <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate({ to: "/configurations/presets/new" })}>
        Create
      </Button>
    ) : resolvedTab === "effective" ? (
      <Button type="primary" icon={<SendOutlined />} onClick={() => setIsRequestModalOpen(true)}>
        Request
      </Button>
    ) : (
      <Button
        type="primary"
        icon={<PlusOutlined />}
        onClick={() =>
          navigate({
            to: "/configurations/new",
            search: { type: urlScope ?? "ACCOUNT" },
          })
        }
      >
        Create
      </Button>
    )

  const tabs = [
    ...(canManageAccount
      ? [
          { key: "presets" as TabKey, label: "Presets", children: <PresetsTab /> },
          { key: "configurations" as TabKey, label: "Configurations", children: <ConfigurationsListTab /> },
          { key: "effective" as TabKey, label: "Effective", children: <EffectiveTab /> },
        ]
      : []),
  ]

  return (
    <Card
      classNames={{
        root: "page-card",
        body: "page-card-body",
      }}
      title={
        <Row justify="start" align="middle">
          <Col flex="none" className="page-title-container">
            <Title level={3} className="page-card-title">
              Configurations
            </Title>
          </Col>
        </Row>
      }
      extra={headerAction}
    >
      <ConfigurationFilters
        tab={resolvedTab}
        values={{
          searchTerm,
          scope: urlScope,
          showAll,
          accountUid: urlAccountUid,
          userUid: urlUserUid,
          versionMin: urlVersionMin,
          versionMax: urlVersionMax,
          strategy: urlStrategy,
          targetAccountUid: urlTargetAccountUid,
          targetUserUid: urlTargetUserUid,
        }}
        isRootAdmin={isRootAdmin}
        onChange={handleFilterChange}
      />
      <Tabs
        className="configurations-tabs"
        items={tabs}
        activeKey={resolvedTab}
        destroyOnHidden
        onChange={handleTabChange}
      />
      <RequestEffectiveModal open={isRequestModalOpen} onClose={() => setIsRequestModalOpen(false)} />
    </Card>
  )
}

export default ConfigurationsPage
