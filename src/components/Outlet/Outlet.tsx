import { MenuOutlined } from "@ant-design/icons"
import { Link, Outlet } from "@tanstack/react-router"
import { Button, Col, Grid, Layout, Row } from "antd"
import { type CSSProperties, useEffect, useState } from "react"

import "./styles.css"
import Breadcrumbs from "../Breadcrumbs"
import LoginInfo from "../LoginInfo"
import Logo from "../Logo"
import { NAVBAR_HEIGHT } from "../layout.constants"
import NavbarGhost from "../NavbarGhost"
import SessionExpiryBanner from "../SessionExpiryBanner"
import Sidebar from "../Sidebar"
import { SIDEBAR_COLLAPSED_WIDTH, SIDEBAR_WIDTH } from "../Sidebar/sidebar.constants"
import SidebarGhost from "../SidebarGhost"

const { Header, Content } = Layout

const SIDEBAR_COLLAPSED_STORAGE_KEY = "sidebar-collapsed"

const AppOutlet = () => {
  const screens = Grid.useBreakpoint()
  const isMobile = screens.lg === false
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    if (typeof window === "undefined") {
      return false
    }
    const savedValue = localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY)
    return savedValue === "true"
  })
  useEffect(() => {
    const isCollapsed = localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === "true"
    setIsSidebarCollapsed(isCollapsed)
  }, [])
  useEffect(() => {
    localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(isSidebarCollapsed))
  }, [isSidebarCollapsed])
  const sidebarWidth = isSidebarCollapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH
  const layoutStyle = {
    "--navbar-height": `${NAVBAR_HEIGHT}px`,
    "--sidebar-width": `${sidebarWidth}px`,
  } as CSSProperties

  return (
    <Layout className="outlet-layout" style={layoutStyle}>
      <SessionExpiryBanner />
      <Header className="outlet-header">
        <Link to={"/"} className="outlet-header-left">
          <Logo className="outlet-logo" />
        </Link>
        {!isMobile && (
          <div className="outlet-header-right">
            <LoginInfo />
          </div>
        )}
        {isMobile && (
          <Button
            type="text"
            className="outlet-menu-button"
            icon={<MenuOutlined />}
            aria-label="Open menu"
            onClick={() => setIsMobileMenuOpen(true)}
          />
        )}
      </Header>
      <NavbarGhost />
      <Layout className="outlet-body-layout">
        <Sidebar
          collapsed={isSidebarCollapsed}
          onToggle={setIsSidebarCollapsed}
          isMobile={isMobile}
          isMobileOpen={isMobileMenuOpen}
          onMobileClose={() => setIsMobileMenuOpen(false)}
        />
        {!isMobile && <SidebarGhost />}
        <Layout className="outlet-content-layout">
          <Breadcrumbs />
          <Content>
            <Row>
              <Col span={24} offset={0}>
                <Outlet />
              </Col>
            </Row>
          </Content>
        </Layout>
      </Layout>
    </Layout>
  )
}

export default AppOutlet
