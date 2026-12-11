export enum ECaseFileStatus {
  Pending = "PENDING",
  Uploaded = "UPLOADED",
  Reupload = "REUPLOAD",
}

export enum EUploadType {
  WithLock = "withLock",
  ForCurrentUserLock = "forCurrentUserLock",
  IgnoreLock = "ignoreLock",
}

export interface CaseFile {
  uid: string // UUID
  key: string
  status: ECaseFileStatus
  caseCode: string
  createdAt: string // ISO8601 (OffsetDateTime)
  updatedAt: string // ISO8601 (OffsetDateTime)
}

export interface CaseFileList {
  data: CaseFile[]
  totalCount: number
  totalPages: number
  pageNumber: number
  hasNext: boolean
  hasPrev: boolean
}

export enum EFolderItemType {
  Folder = "FOLDER",
  File = "FILE",
}

export enum EFolderStatus {
  Uploaded = "UPLOADED",
  Synchronizing = "SYNCHRONIZING",
}

export interface FolderItem {
  type: EFolderItemType
  name: string
  path: string
  status: string
  uid?: string
  fileSize?: number
  createdAt?: string
  updatedAt?: string
}

export interface FolderContents {
  path: string
  data: FolderItem[]
  totalCount: number
  totalPages: number
  pageNumber: number
  hasNext: boolean
  hasPrev: boolean
}
