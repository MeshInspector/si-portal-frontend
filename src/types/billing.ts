export interface BillingProfile {
  accountUid: string
  chargebeeCustomerId: string | null
  currentPlanCode: string | null
  currentPlanStatus: string
  accessStatus: string
  lastPaymentStatus: string | null
  currentBalance: number
  canPerformBillableOperations: boolean
}

export type BalanceSourceType = string

export interface BalanceHistoryItem {
  operationType: string
  sourceType: BalanceSourceType
  amountDelta: number | string
  balanceBefore: number | string
  balanceAfter: number | string
  sourceRef: string | null
  actorUserUid: string | null
  actorUserName: string | null
  reason: string | null
  createdAt: string
}

export interface BalanceHistoryListResponse {
  items: BalanceHistoryItem[]
  totalCount: number
  page: number
  pageSize: number
}

export interface BalanceAdjustmentRequest {
  accountUid: string
  amount: number
  reason: string
  idempotencyKey: string
}

export interface BalanceAdjustmentResponse {
  accountUid: string
  amountApplied: number
  balanceBefore: number
  balanceAfter: number
}

export type ClientTransactionType = "SPENDING" | "TOP_UP"

export interface ClientSpendItem {
  accountUid: string
  accountName: string
  currentBalance: number | string
  totalSpent: number | string
  totalToppedUp: number | string
  spentLast7Days: number | string
  spentLast30Days: number | string
  lastActivityAt: string | null
}

export interface ClientsSpendSummary {
  clientsCount: number
  activeClientsCount: number
  totalSpent: number | string
  totalToppedUp: number | string
  totalBalance: number | string
  spentLast7Days: number | string
  spentLast30Days: number | string
  clients: ClientSpendItem[]
}

export interface ClientTransactionItem extends BalanceHistoryItem {
  id: number
  accountUid: string
  accountName: string
}

export interface ClientTransactionListResponse {
  items: ClientTransactionItem[]
  totalCount: number
  page: number
  pageSize: number
}

export interface OperationPriceItem {
  operationCode: string
  name: string
  defaultCreditsCost: number
  overrideCreditsCost: number | null
  effectiveCreditsCost: number
}

export interface OperationPriceListResponse {
  accountUid: string
  items: OperationPriceItem[]
}
