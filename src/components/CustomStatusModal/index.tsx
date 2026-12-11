import { useMutation, useQueryClient } from "@tanstack/react-query"
import { App as AntApp, Input, Modal } from "antd"
import type React from "react"
import { useEffect, useState } from "react"

import "./styles.css"
import { useNotifications } from "../../hooks/use-notifications.hook"
import { CmsApiService } from "../../services"

interface CustomStatusModalProps {
  caseCode: string
  status?: string
  isOpened: boolean
  onCancel: () => void
}

const CustomStatusModal: React.FC<CustomStatusModalProps> = ({ caseCode, status, isOpened, onCancel }) => {
  const { message } = AntApp.useApp()
  const { notification } = useNotifications()
  const queryClient = useQueryClient()
  const [customStatus, setCustomStatus] = useState(status || "")

  useEffect(() => {
    if (isOpened) {
      setCustomStatus(status || "")
    }
  }, [isOpened, status])

  const customStatusMutation = useMutation({
    mutationFn: (status: string) => CmsApiService.updateCaseStatus(caseCode, status),
    onSuccess: () => {
      message.success("Case status updated successfully")
      queryClient.invalidateQueries({ queryKey: ["case", caseCode] })
      queryClient.invalidateQueries({ queryKey: ["case-history", caseCode] })
      handleCancel()
    },
    onError: (error) => {
      notification.error(error, "Failed to update case status")
    },
  })

  const handleCustomStatus = () => {
    if (customStatus.trim()) {
      customStatusMutation.mutate(customStatus.trim())
    }
  }

  const handleCancel = () => {
    setCustomStatus("")
    onCancel()
  }

  return (
    <Modal
      title="Set Status"
      open={isOpened}
      onOk={handleCustomStatus}
      onCancel={handleCancel}
      okText="Set Status"
      cancelText="Cancel"
      confirmLoading={customStatusMutation.isPending}
      okButtonProps={{ disabled: !customStatus.trim() }}
    >
      <Input
        placeholder="Enter status"
        value={customStatus}
        onChange={(e) => setCustomStatus(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            handleCustomStatus()
          }
        }}
        disabled={customStatusMutation.isPending}
        allowClear
        className="custom-status-input"
      />
    </Modal>
  )
}

export default CustomStatusModal
