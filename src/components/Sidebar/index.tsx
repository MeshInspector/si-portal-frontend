import { TeamOutlined } from "@ant-design/icons"
import { Link, useLocation } from "@tanstack/react-router"
import { ConfigProvider, Drawer, Layout, Menu, type MenuProps } from "antd"

import { useAccessControl } from "../../hooks/use-access-control.hook.ts"
import { LoginInfoMobile } from "../LoginInfo"
import Logo from "../Logo"
import ThemeToggle from "../ThemeToggle/ThemeToggle"
import BillingAndUsageIcon from "./icons/BillingAndUsageIcon.tsx"
import CasesIcon from "./icons/CasesIcon.tsx"
import ConfigurationsIcon from "./icons/ConfigurationsIcon.tsx"
import IdpConfigurationIcon from "./icons/IdpConfigurationIcon.tsx"
import OrganizationIcon from "./icons/OrganizationIcon.tsx"
import UserProfileIcon from "./icons/UserProfileIcon.tsx"
import { SIDEBAR_COLLAPSED_WIDTH, SIDEBAR_WIDTH } from "./sidebar.constants"
import "./styles.css"

const { Sider } = Layout

const MENU_THEME = { components: { Menu: { iconSize: 18, collapsedIconSize: 18 } } }

type SidebarProps = {
  collapsed: boolean
  onToggle: (collapsed: boolean) => void
  isMobile: boolean
  isMobileOpen: boolean
  onMobileClose: () => void
}

const Sidebar = ({ collapsed, onToggle, isMobile, isMobileOpen, onMobileClose }: SidebarProps) => {
  const location = useLocation()
  const { canManageAccount, canManageExternalIdp, canManageBilling, canManageClients } = useAccessControl()

  const menuItems: MenuProps["items"] = [
    { key: "/cases", icon: <CasesIcon />, label: <Link to="/cases">Cases</Link> },
    ...(canManageBilling
      ? [{ key: "/billing", icon: <BillingAndUsageIcon />, label: <Link to="/billing">Billing & Usage</Link> }]
      : []),
    ...(canManageAccount
      ? [{ key: "/organization", icon: <OrganizationIcon />, label: <Link to="/organization">Organization</Link> }]
      : []),
    ...(canManageClients
      ? [{ key: "/clients", icon: <TeamOutlined />, label: <Link to="/clients">My Clients</Link> }]
      : []),
    ...(canManageExternalIdp
      ? [
          {
            key: "/idp-configuration",
            icon: <IdpConfigurationIcon />,
            label: <Link to="/idp-configuration">IdP Configuration</Link>,
          },
        ]
      : []),
    ...(canManageAccount
      ? [
          {
            key: "/configurations",
            icon: <ConfigurationsIcon />,
            label: <Link to="/configurations">Configurations</Link>,
          },
        ]
      : []),
    { type: "divider" },
    { key: "/user-profile", icon: <UserProfileIcon />, label: <Link to="/user-profile">User Profile</Link> },
  ]

  const getSelectedKey = () => {
    const pathname = location.pathname
    if (pathname.startsWith("/billing")) return "/billing"
    if (pathname.startsWith("/idp-configuration")) return "/idp-configuration"
    if (pathname.startsWith("/organization")) return "/organization"
    if (pathname.startsWith("/clients")) return "/clients"
    if (pathname.startsWith("/configurations")) return "/configurations"
    if (pathname.startsWith("/user-profile")) return "/user-profile"
    if (pathname.startsWith("/settings")) return "/organization"
    if (pathname.startsWith("/cases")) return "/cases"
    return ""
  }

  if (isMobile) {
    return (
      <Drawer
        placement="right"
        open={isMobileOpen}
        onClose={onMobileClose}
        size={288}
        title={
          <Link to="/" onClick={onMobileClose} aria-label="Home">
            <Logo className="sidebar-drawer-logo" />
          </Link>
        }
        closable={{ placement: "end" }}
        classNames={{ root: "sidebar-drawer", header: "sidebar-drawer-header", body: "sidebar-drawer-body" }}
      >
        <div className="sidebar-content">
          <ConfigProvider theme={MENU_THEME}>
            <Menu mode="inline" selectedKeys={[getSelectedKey()]} items={menuItems} onClick={onMobileClose} />
          </ConfigProvider>
        </div>
        <div className="sidebar-drawer-theme">
          <ThemeToggle />
        </div>
        <LoginInfoMobile onNavigate={onMobileClose} />
      </Drawer>
    )
  }

  return (
    <Sider
      collapsible
      collapsed={collapsed}
      onCollapse={onToggle}
      className={collapsed ? "sidebar sidebar--collapsed no-inline-border" : "sidebar no-inline-border"}
      width={SIDEBAR_WIDTH}
      collapsedWidth={SIDEBAR_COLLAPSED_WIDTH}
      breakpoint={"md"}
      trigger={null}
    >
      <button
        type="button"
        className="sidebar-toggle"
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        onClick={() => onToggle(!collapsed)}
      >
        <svg viewBox="0 0 14 14" aria-hidden="true">
          <path
            d="M3 4.5L7 9.5L11 4.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <div className="sidebar-content">
        <ConfigProvider theme={MENU_THEME}>
          <Menu mode="inline" selectedKeys={[getSelectedKey()]} items={menuItems} />
        </ConfigProvider>
      </div>
      <div className="sidebar-footer">
        <ThemeToggle />
      </div>
    </Sider>
  )
}

export default Sidebar
