export enum ECaseLinkType {
  /** The linked case is the original one that the current case refines. */
  REFINED_CASE = "REFINED_CASE",
  /** The linked case is a refinement created for the current case. */
  REFINEMENT = "REFINEMENT",
}

export interface CaseLink {
  linkType: ECaseLinkType
  caseCode: string
  createdAt?: string | null
}

export interface CaseTagRequest {
  name: string
  value: string
}

export interface CaseTag {
  name: string
  value: string
  isHidden: boolean
  createdAt: string
  updatedAt: string
}

export interface Case {
  code: string
  description: string
  caseName: string
  doctorFirstName: string | null
  doctorLastName: string | null
  patientFirstName: string
  patientLastName: string
  externalId?: string | null
  caseType?: string | null
  isLocked: boolean
  lockedBy?: string | null
  lockedAt?: string | null // ISO8601 (OffsetDateTime)
  isSyncing: boolean
  syncStartedByUid?: string | null
  syncStartedAt?: string | null // ISO8601 (OffsetDateTime)
  status?: string
  approvalStatus?: string
  accountUid?: string | null
  accountName?: string | null
  createdByUid?: string | null
  linkedCases?: CaseLink[] | null
  tags?: CaseTag[]
  createdAt: string // ISO8601 (OffsetDateTime)
  updatedAt: string // ISO8601 (OffsetDateTime)
}

export enum ECaseType {
  ALIGNERS = "ALIGNERS",
  RETAINER = "RETAINER",
  NIGHTGUARDS = "NIGHTGUARDS",
  BRACES = "BRACES",
  VENEER = "VENEER",
  MODEL_PREPARATION = "MODEL_PREPARATION",
}

export interface CreateCaseRequest {
  caseName: string
  patientFirstName: string
  patientLastName: string
  caseType: ECaseType
  doctorFirstName?: string
  doctorLastName?: string
  description?: string
  externalId?: string
  linkedCases?: CaseLink[]
  tags?: CaseTagRequest[]
}

export interface UpdateCaseRequest {
  caseName: string
  patientFirstName: string
  patientLastName: string
  caseType?: ECaseType | null
  doctorFirstName?: string | null
  doctorLastName?: string | null
  description?: string | null
  externalId?: string | null
}

export enum ECaseStatus {
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
}

export interface CaseList {
  items: Case[]
  totalCount: number
  totalPages: number
  pageNumber: number
  hasNext: boolean
  hasPrev: boolean
}

interface CaseAccessSubjectBase {
  createdByUserUid: string | null
  createdAt: string // ISO8601 (OffsetDateTime)
}

export interface CaseUserAccessSubject extends CaseAccessSubjectBase {
  type: "USER"
  userUid: string
  firstName: string | null
  lastName: string | null
  email: string | null
}

export interface CaseGroupAccessSubject extends CaseAccessSubjectBase {
  type: "GROUP"
  groupUid: string
  groupName: string | null
}

export type CaseAccessSubject = CaseUserAccessSubject | CaseGroupAccessSubject

export interface CaseAccessRequest {
  userUid?: string
  groupUids?: string[]
}

export interface CaseLockState {
  isLocked: boolean
  canBeUnlocked: boolean
  caseCode: string
  canBeModified: boolean
  isAlreadyLockedByCurrentUser: boolean
  isSyncedByCurrentUser: boolean
  isSyncing: boolean
  canSyncingBeInterrupted: boolean
}
