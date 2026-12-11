import { useLocation, useRouter } from "@tanstack/react-router"
import { Card, Grid, Space } from "antd"
import type { ReactNode } from "react"

import { useAccessControl } from "../../hooks/use-access-control.hook.ts"

const MEMBERS_KEY = "/organization/members"
const GROUPS_KEY = "/organization/groups"
const ROLES_KEY = "/organization/roles"
const INVITES_KEY = "/organization/invites"
const API_KEYS_KEY = "/organization/api-keys"
const WEBHOOKS_KEY = "/organization/webhook-configurations"

type TabKey =
  | typeof MEMBERS_KEY
  | typeof GROUPS_KEY
  | typeof ROLES_KEY
  | typeof INVITES_KEY
  | typeof API_KEYS_KEY
  | typeof WEBHOOKS_KEY

const TAB_LIST = [
  { key: MEMBERS_KEY, tab: "Members" },
  { key: GROUPS_KEY, tab: "Groups" },
  { key: ROLES_KEY, tab: "Roles" },
  { key: INVITES_KEY, tab: "Invites" },
  { key: API_KEYS_KEY, tab: "API Keys" },
]

const WEBHOOKS_TAB = { key: WEBHOOKS_KEY, tab: "Webhooks" }

const getActiveKey = (pathname: string): TabKey => {
  if (pathname.startsWith(GROUPS_KEY)) return GROUPS_KEY
  if (pathname.startsWith(ROLES_KEY)) return ROLES_KEY
  if (pathname.startsWith(INVITES_KEY)) return INVITES_KEY
  if (pathname.startsWith(API_KEYS_KEY)) return API_KEYS_KEY
  if (pathname.startsWith(WEBHOOKS_KEY)) return WEBHOOKS_KEY
  return MEMBERS_KEY
}

type OrganizationTabsCardProps = {
  extra?: ReactNode
  action?: ReactNode
  children: ReactNode
}

const OrganizationTabsCard = ({ extra, action, children }: OrganizationTabsCardProps) => {
  const router = useRouter()
  const location = useLocation()
  const { canManageWebhookConfigurations } = useAccessControl()
  const screens = Grid.useBreakpoint()
  const isMobile = screens.md === false
  const tabList = canManageWebhookConfigurations ? [...TAB_LIST, WEBHOOKS_TAB] : TAB_LIST

  return (
    <Card
      classNames={{ root: "organization-tabs-card page-card", body: "page-card-body" }}
      tabList={tabList}
      activeTabKey={getActiveKey(location.pathname)}
      onTabChange={(key) => router.navigate({ to: key as TabKey })}
      tabBarExtraContent={
        isMobile ? (
          action
        ) : (
          <Space>
            {extra}
            {action}
          </Space>
        )
      }
    >
      {isMobile && extra && <div className="organization-tabs-extra">{extra}</div>}
      {children}
    </Card>
  )
}

export default OrganizationTabsCard
