export interface BillingPlan {
  code: string
  name: string
  monthlyFee: number
  creditsPerMonth: number
  discount: string
  anchor?: string
}

export interface TopupTier {
  code: string
  pay: number
  credits: number
  bonus: number
  totalCredits: number
  effectivePerCredit: number
}

export const ALIGNER_OPERATION_CODE = "caseExport:ALIGNER"

export const BILLING_PLANS: BillingPlan[] = [
  {
    code: "practice_10",
    name: "Practice 10",
    monthlyFee: 270,
    creditsPerMonth: 300,
    discount: "10%",
  },
  {
    code: "pro_15",
    name: "Pro 15",
    monthlyFee: 380,
    creditsPerMonth: 450,
    discount: "15%",
  },
  {
    code: "scale_30",
    name: "Scale 30",
    monthlyFee: 720,
    creditsPerMonth: 900,
    discount: "20%",
  },
]
// TODO: All the plans and topups should be fetched from the backend, we have them there.
export const TOPUP_TIERS: TopupTier[] = [
  { code: "topup_150", pay: 150, credits: 150, bonus: 0, totalCredits: 150, effectivePerCredit: 1.0 },
  { code: "topup_300", pay: 300, credits: 300, bonus: 30, totalCredits: 330, effectivePerCredit: 0.91 },
  { code: "topup_600", pay: 600, credits: 600, bonus: 90, totalCredits: 690, effectivePerCredit: 0.87 },
  { code: "topup_1500", pay: 1500, credits: 1500, bonus: 300, totalCredits: 1800, effectivePerCredit: 0.83 },
]

// Test-only items — visible only to ROOT_ADMIN users. Backed by billing service test entries.
export const TEST_BILLING_PLANS: BillingPlan[] = [
  {
    code: "test_1",
    name: "Test 1 (Monthly)",
    monthlyFee: 1,
    creditsPerMonth: 1,
    discount: "—",
    anchor: "Internal testing only",
  },
  {
    code: "test_1_daily",
    name: "Test 1 (Daily)",
    monthlyFee: 1,
    creditsPerMonth: 1,
    discount: "—",
    anchor: "Internal testing only",
  },
]

export const TEST_TOPUP_TIERS: TopupTier[] = [
  { code: "topup_1", pay: 1, credits: 1, bonus: 0, totalCredits: 1, effectivePerCredit: 1.0 },
]

export interface ProductPricing {
  name: string
  operationCode: string
  description: string
  features: string[]
}

export const PRODUCT_PRICING: ProductPricing[] = [
  {
    name: "Aligner case",
    operationCode: ALIGNER_OPERATION_CODE,
    description: "Full treatment plan for one patient",
    features: [
      "Setup & staging with unlimited setups",
      "Production-ready STL export",
      "Intraoral scans & CBCT supported",
    ],
  },
  {
    name: "Retainer",
    operationCode: "caseExport:RETAINER",
    description: "Upper & lower - 2 models + 2 direct-print files",
    features: ["Print-ready arch models", "Direct-printable retainers"],
  },
  {
    name: "Night Guard",
    operationCode: "caseExport:NIGHTGUARDS",
    description: "Upper & lower night-guard models",
    features: ["2 print-ready models", "Direct-print export"],
  },
]

export const PAY_AS_YOU_GO_LABEL = "Pay As You Go"

export const SALES_CONTACT_URL = "mailto:marketing@smileinspector.io"

export const findPlanByCode = (code: string | null | undefined): BillingPlan | undefined =>
  code ? [...BILLING_PLANS, ...TEST_BILLING_PLANS].find((plan) => plan.code === code) : undefined
