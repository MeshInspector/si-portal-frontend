const OPERATION_TYPE_LABELS: Record<string, string> = {
  MANUAL_ADJUSTMENT: "Manual adjustment",
  SUBSCRIPTION_GRANT: "Subscription grant",
  TOPUP_GRANT: "Top-up grant",
  TRIAL_GRANT: "Trial grant",
  PAY_AS_YOU_GO_GRANT: "Pay-as-you-go grant",
  "CASEEXPORT:RETAINER": "Case export: Retainer",
  "CASEEXPORT:NIGHTGUARDS": "Case export: Nightguards",
  "CASEEXPORT:ORTHODONTIC": "Case export: Aligner",
  "CASEEXPORT:ORTHODONTICAL": "Case export: Aligner",
  "CASEEXPORT:BRACES": "Case export: Braces",
  "CASEEXPORT:ALIGNER": "Case export: Aligner",
  "CASEEXPORT:VENEER": "Case export: Veneer",
  "CASEEXPORT:MODEL_PREPARATION": "Case export: Model Preparation",
  "AI:SEGMENTATION_V1": "AI: Segmentation v1",
  "AI:SEGMENTATION_V2": "AI: Segmentation v2",
  "AI:ARTICULATION_V1": "AI: Articulation v1",
  "AI:ARTICULATION_V2": "AI: Articulation v2",
  "AI:CBCT_SEGMENTATION": "AI: CBCT Segmentation",
  "AI:FINAL_POSITION": "AI: Final Position",
  "CLOUD:MODEL_PREPARATION": "Model Preparation",
}

export const formatOperationType = (value: string): string => OPERATION_TYPE_LABELS[value?.toUpperCase()] ?? value

const SOURCE_TYPE_LABELS: Record<string, string> = {
  CHARGEBEE: "Chargebee",
  MANUAL: "Manual",
  TRIAL: "Trial",
  PAY_AS_YOU_GO: "Pay-as-you-go",
  USAGE: "Usage",
  USAGE_REFUND: "Usage refund",
}

export const formatSourceType = (value: string): string => SOURCE_TYPE_LABELS[value?.toUpperCase()] ?? value

export const formatAmount = (value: number | string): string => {
  const num = Number(value)
  if (Number.isNaN(num)) return String(value)
  if (num > 0) return `+${num.toFixed(2)}`
  return num.toFixed(2)
}

export const amountClassName = (value: number | string): string => {
  const num = Number(value)
  if (Number.isNaN(num) || num === 0) return ""
  return num > 0 ? "balance-history-amount--positive" : "balance-history-amount--negative"
}

export const formatBalance = (value: number | string): string => {
  const num = Number(value)
  if (Number.isNaN(num)) return String(value)
  return num.toFixed(2)
}
