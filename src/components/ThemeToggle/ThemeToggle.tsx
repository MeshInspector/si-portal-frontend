import { MoonOutlined, SunOutlined } from "@ant-design/icons"
import { Switch } from "antd"
import type React from "react"
import { useEffect, useState } from "react"

import { useTheme } from "../../contexts/ThemeContext.tsx"
import "./styles.css"

const ThemeToggle: React.FC = () => {
  const { toggleTheme } = useTheme()
  const [currentTheme, setCurrentTheme] = useState<string>(() => {
    const savedTheme = localStorage.getItem("theme")
    if (savedTheme) {
      return savedTheme
    }

    if (typeof window !== "undefined" && window.matchMedia) {
      return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
    }

    return "light"
  })

  const handleToggleTheme = (checked: boolean) => {
    const newTheme = checked ? "dark" : "light"
    setCurrentTheme(() => newTheme)
    toggleTheme(newTheme)
  }

  useEffect(() => {
    const handleStorageChange = () => {
      const savedTheme = localStorage.getItem("theme")
      if (savedTheme) {
        setCurrentTheme(savedTheme)
      }
    }

    window.addEventListener("storage", handleStorageChange)
    return () => window.removeEventListener("storage", handleStorageChange)
  }, [])

  return (
    <Switch
      checked={currentTheme === "dark"}
      className="theme-toggle"
      checkedChildren={<MoonOutlined />}
      unCheckedChildren={<SunOutlined />}
      onChange={handleToggleTheme}
      title={`Switch to ${currentTheme === "dark" ? "light" : "dark"} theme`}
      aria-label="Toggle theme"
      size={"default"}
    />
  )
}

export default ThemeToggle
