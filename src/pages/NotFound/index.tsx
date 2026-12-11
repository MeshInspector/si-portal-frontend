import { useNavigate, useRouter } from "@tanstack/react-router"
import { Button, Result, Space } from "antd"

interface NotFoundProps {
  title?: string
  subTitle?: string
  homeLabel?: string
  homeTo?: string
  backLabel?: string
}

export const NotFound = ({
  title = "404",
  subTitle = "Sorry, the page you visited does not exist.",
  homeLabel = "Back Home",
  homeTo = "/",
  backLabel = "Go Back",
}: NotFoundProps) => {
  const navigate = useNavigate()
  const router = useRouter()

  const canGoBack =
    (typeof router.history.canGoBack === "function" && router.history.canGoBack()) ||
    (typeof window !== "undefined" && window.history.length > 1)
  const handleGoBack = () => router.history.back()
  const handleGoHome = () => navigate({ to: homeTo })

  return (
    <Result
      status="404"
      title={title}
      subTitle={subTitle}
      extra={
        <Space wrap>
          {canGoBack && <Button onClick={handleGoBack}>{backLabel}</Button>}
          <Button type="primary" onClick={handleGoHome}>
            {homeLabel}
          </Button>
        </Space>
      }
    />
  )
}
