import { App as AntApp } from "antd"
import { useCallback, useMemo } from "react"

import { parseError } from "../utils/error.util.ts"

export const useNotifications = () => {
  const { notification: antdNotification } = AntApp.useApp()

  const error = useCallback(
    (error: Error, title: string = "Error") => {
      const errorMessage = parseError(error)
      antdNotification.error({
        title,
        description: errorMessage,
        duration: 5,
        placement: "topRight",
        showProgress: true,
        pauseOnHover: true,
      })
    },
    [antdNotification],
  )

  const success = useCallback(
    (title: string, description?: string) => {
      antdNotification.success({
        title,
        description,
        duration: 3,
        placement: "topRight",
        showProgress: true,
        pauseOnHover: true,
      })
    },
    [antdNotification],
  )

  const warning = useCallback(
    (title: string, description?: string) => {
      antdNotification.warning({
        title,
        description,
        duration: 4,
        placement: "topRight",
        showProgress: true,
        pauseOnHover: true,
      })
    },
    [antdNotification],
  )

  const info = useCallback(
    (title: string, description?: string) => {
      antdNotification.info({
        title,
        description,
        duration: 3,
        placement: "topRight",
        showProgress: true,
        pauseOnHover: true,
      })
    },
    [antdNotification],
  )

  const notification = useMemo(() => ({ error, success, warning, info }), [error, success, warning, info])

  return { notification }
}
