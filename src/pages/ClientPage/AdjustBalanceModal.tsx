import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useRouter } from "@tanstack/react-router"
import { Form, Input, InputNumber, Modal, Radio, Space, Statistic } from "antd"

import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { BillingApiService } from "../../services"

export const SUB_ACCOUNT_MAX_BALANCE = 500

type Operation = "TOPUP" | "DEDUCT"

interface AdjustBalanceFormValues {
  operation: Operation
  amount: number
  reason: string
}

interface AdjustBalanceModalProps {
  open: boolean
  accountUid: string
  currentBalance: number
  maxBalance?: number
  onClose: () => void
}

const AdjustBalanceModal = ({ open, accountUid, currentBalance, maxBalance, onClose }: AdjustBalanceModalProps) => {
  const [form] = Form.useForm<AdjustBalanceFormValues>()
  const queryClient = useQueryClient()
  const router = useRouter()
  const { notification } = useNotifications()
  const operation = Form.useWatch("operation", form)
  const isLocked = !operation

  const { mutate: adjustBalance, isPending } = useMutation({
    mutationFn: BillingApiService.adjustBalance,
    onSuccess: async () => {
      notification.success("Balance adjusted")
      await queryClient.invalidateQueries({ queryKey: ["billing", "profile", accountUid] })
      await queryClient.invalidateQueries({ queryKey: ["billing", "usage", "history", accountUid] })
      await queryClient.invalidateQueries({ queryKey: ["billing", "clients"] })
      await router.invalidate()
      onClose()
    },
    onError: (error: Error) => {
      notification.error(error, "Failed to adjust balance")
    },
  })

  const handleSubmit = (values: AdjustBalanceFormValues) => {
    adjustBalance({
      accountUid,
      amount: values.operation === "DEDUCT" ? -values.amount : values.amount,
      reason: values.reason.trim(),
      idempotencyKey: crypto.randomUUID(),
    })
  }

  const validateAmount = (_: unknown, value: number | null | undefined) => {
    if (value == null) {
      return Promise.resolve()
    }
    if (!Number.isInteger(value) || value <= 0) {
      return Promise.reject(new Error("Amount must be a positive integer"))
    }
    if (maxBalance === undefined) {
      return Promise.resolve()
    }
    const balanceAfter = operation === "DEDUCT" ? currentBalance - value : currentBalance + value
    if (balanceAfter < 0) {
      return Promise.reject(new Error(`Balance cannot go below 0 (max deduction is ${currentBalance})`))
    }
    if (balanceAfter > maxBalance) {
      return Promise.reject(
        new Error(`Balance cannot exceed ${maxBalance} credits (max top-up is ${maxBalance - currentBalance})`),
      )
    }
    return Promise.resolve()
  }

  return (
    <Modal
      open={open}
      title="Adjust Balance"
      okText="Confirm"
      cancelText="Cancel"
      onOk={() => form.submit()}
      onCancel={onClose}
      confirmLoading={isPending}
      destroyOnHidden
      afterClose={() => form.resetFields()}
      maskClosable={!isPending}
    >
      <Form form={form} layout="vertical" onFinish={handleSubmit} disabled={isPending} preserve={false}>
        <Space size="large" align="start" style={{ marginBottom: 16 }}>
          <Statistic title="Current Balance" value={currentBalance} />
          {maxBalance !== undefined ? <Statistic title="Max Balance" value={maxBalance} /> : null}
          <Form.Item
            name="operation"
            label="Operation"
            rules={[{ required: true, message: "Select operation" }]}
            style={{ marginBottom: 0 }}
          >
            <Radio.Group>
              <Radio.Button value="TOPUP">Topup</Radio.Button>
              <Radio.Button value="DEDUCT">Deduct</Radio.Button>
            </Radio.Group>
          </Form.Item>
        </Space>

        <Form.Item
          name="amount"
          label="Amount"
          rules={[{ required: true, message: "Enter amount" }, { validator: validateAmount }]}
          dependencies={["operation"]}
        >
          <InputNumber
            disabled={isLocked}
            min={1}
            step={1}
            precision={0}
            style={{ width: "100%" }}
            placeholder={isLocked ? "Select operation first" : "Enter amount"}
          />
        </Form.Item>

        <Form.Item
          name="reason"
          label="Reason"
          rules={[
            { required: true, message: "Enter a reason" },
            {
              validator: (_, value: string | undefined) =>
                value && value.trim().length > 0
                  ? Promise.resolve()
                  : Promise.reject(new Error("Reason cannot be empty")),
            },
          ]}
        >
          <Input.TextArea
            disabled={isLocked}
            rows={4}
            placeholder={isLocked ? "Select operation first" : "Reason for adjustment"}
          />
        </Form.Item>
      </Form>
    </Modal>
  )
}

export default AdjustBalanceModal
