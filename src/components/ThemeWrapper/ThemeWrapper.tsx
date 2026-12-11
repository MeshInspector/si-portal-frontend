import { theme as antdTheme, ConfigProvider, Grid } from "antd"
import type React from "react"
import { useEffect, useState } from "react"

import type { ThemeMode } from "../../styles/theme.constants"
import { THEME_COLORS, THEME_CSS_VARIABLES } from "../../styles/theme.constants"

interface ThemeWrapperProps {
  children: React.ReactNode
}

const ThemeWrapper: React.FC<ThemeWrapperProps> = ({ children }: ThemeWrapperProps) => {
  const [currentTheme, setCurrentTheme] = useState<ThemeMode>(() => {
    const savedTheme = localStorage.getItem("theme")
    if (savedTheme) {
      return savedTheme as ThemeMode
    }

    if (typeof window !== "undefined" && window.matchMedia) {
      return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
    }

    return "light"
  })

  useEffect(() => {
    const handleStorageChange = () => {
      const savedTheme = localStorage.getItem("theme")
      if (savedTheme) {
        setCurrentTheme(savedTheme as ThemeMode)
      }
    }

    window.addEventListener("storage", handleStorageChange)
    return () => window.removeEventListener("storage", handleStorageChange)
  }, [])

  const screens = Grid.useBreakpoint()
  const isMobile = screens.md === false
  const isDark = currentTheme === "dark"
  const themeColors = THEME_COLORS[isDark ? "dark" : "light"]

  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty(THEME_CSS_VARIABLES.pageBg, themeColors.pageBg)
    root.style.setProperty(THEME_CSS_VARIABLES.cardBg, themeColors.cardBg)
    root.style.setProperty(THEME_CSS_VARIABLES.tableBg, themeColors.tableBg)
    root.style.setProperty(THEME_CSS_VARIABLES.cardText, themeColors.cardText)
    root.style.setProperty(THEME_CSS_VARIABLES.textSecondary, themeColors.textSecondary)
    root.style.setProperty(THEME_CSS_VARIABLES.textInactive, themeColors.textInactive)
    root.style.setProperty(THEME_CSS_VARIABLES.buttonPrimaryBg, themeColors.buttonPrimaryBg)
    root.style.setProperty(THEME_CSS_VARIABLES.buttonPrimaryText, themeColors.buttonPrimaryText)
    root.style.setProperty(THEME_CSS_VARIABLES.sidebarButtonBg, themeColors.sidebarButtonBg)
    root.style.setProperty(THEME_CSS_VARIABLES.appBg, themeColors.appBg)
    root.style.setProperty(THEME_CSS_VARIABLES.danger, themeColors.danger)
    root.style.setProperty(THEME_CSS_VARIABLES.tableRowSelectedBg, themeColors.tableRowSelectedBg)
    root.style.setProperty(THEME_CSS_VARIABLES.textHighlightBg, themeColors.textHighlightBg)
  }, [themeColors])

  return (
    <ConfigProvider
      theme={{
        algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          colorBgBase: themeColors.pageBg,
          colorBgLayout: themeColors.pageBg,
          colorBgContainer: themeColors.cardBg,
          colorBgElevated: themeColors.cardBg,
          colorPrimary: themeColors.buttonPrimaryBg,
          colorText: themeColors.cardText,
          colorTextHeading: themeColors.cardText,
          colorTextSecondary: themeColors.textSecondary,
          colorTextDescription: themeColors.textSecondary,
          colorTextDisabled: themeColors.textInactive,
          colorTextPlaceholder: themeColors.textInactive,
          colorTextLightSolid: themeColors.buttonPrimaryText,
          // 16px inputs stop iOS zooming on focus
          ...(isMobile ? { fontSize: 16, controlHeight: 40 } : {}),
        },
        components: {
          Card: {
            borderRadius: 12,
            colorBgContainer: themeColors.cardBg,
            colorBgBase: themeColors.cardBg,
            algorithm: true,
          },
          Layout: {
            headerBg: themeColors.pageBg,
            headerColor: themeColors.cardText,
            colorBgContainer: themeColors.cardBg,
            colorBgBase: themeColors.pageBg,
            algorithm: true,
          },
          Tabs: {
            algorithm: true,
            colorBgContainer: themeColors.cardBg,
            colorBgBase: themeColors.pageBg,
          },
          Table: {
            algorithm: true,
            headerBorderRadius: 0,
            colorBgContainer: themeColors.tableBg,
            headerBg: themeColors.tableBg,
          },
          Modal: {
            borderRadiusLG: 24,
          },
        },
      }}
    >
      {children}
    </ConfigProvider>
  )
}

export default ThemeWrapper
