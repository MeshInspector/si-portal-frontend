import axios from "axios"

import type {
  Case,
  CaseAccessRequest,
  CaseAccessSubject,
  CaseList,
  CaseLockState,
  CreateCaseRequest,
  UpdateCaseRequest,
} from "../types/case"
import type { CaseFileList, FolderContents } from "../types/case-file.ts"
import type { Comment, CommentInput, CommentList } from "../types/comment.ts"
import { parseError } from "../utils/error.util.ts"
import { createApiClient, resolveApiBaseUrl } from "./api-client.ts"

export type UploadProgressCallback = (filePath: string, percent: number) => void
export type UploadStartCallback = (filePath: string, controller: AbortController) => void

export interface FileDownloadUrlResponse {
  uid: string
  filePath: string
  url: string
  expiresIn: number
}

export interface PresignedUrlsRequestDto {
  filePaths: string[]
}

export interface PresignedUrlResponseDto {
  uid: string
  filePath: string
  url: string
  expiresIn: number
}

export interface UploadsCompleteDto {
  uids: string[]
}

export interface ZipFilesBackgroundJobStatusResponse {
  jobUid: string
  status: string
  zipPresignedUrl?: string | null
}

const apiClient = createApiClient(resolveApiBaseUrl(import.meta.env.VITE_CMS_API_URL))

export interface CasesQueryParams {
  page?: number
  size?: number
  sort?: string
  q?: string
  accountUids?: string[]
  caseType?: string
  createdFrom?: string
  createdTo?: string
}

export interface CaseFilesQueryParams {
  page?: number
  size?: number
  searchTerm?: string
}

export interface CommentQueryParams {
  page?: number
  size?: number
  sort?: string
}

export interface CaseHistoryQueryParams {
  page?: number
  size?: number
  sort?: string
  searchTerm?: string
}

export interface CaseHistoryItem {
  uid: string
  createdAt: string
  actorUid: string
  actorFullName: string
  eventType: string
  actionDescription: string
}

export interface CaseHistoryList {
  items: CaseHistoryItem[]
  totalCount: number
  totalPages: number
  pageNumber: number
  hasNext: boolean
  hasPrev: boolean
}

export interface PatientSharedLink {
  ref: string
  revisionName: string | null
  revisionUid: string | null
  filePaths: string[]
  sharedBy: string
  createdAt: string
  expiresAt: string | null
  viewerLinkUrl: string
}

export interface CaseApplicationLinks {
  appLink: string
  viewerLink: string
  embeddedViewerLink: string
  patientViewerLinks: PatientSharedLink[]
}

// biome-ignore lint/complexity/noStaticOnlyClass: unites api methods in one class
export class CmsApiService {
  static async getCases(params: CasesQueryParams = {}): Promise<CaseList> {
    try {
      const { page = 1, size = 10, sort, q } = params

      const queryParams: Record<string, string | number> = {
        page: page - 1,
        size,
      }

      if (sort) queryParams.sort = sort
      if (q) queryParams.q = q
      if (params.accountUids) queryParams.accountUids = params.accountUids.join(",")
      if (params.caseType) queryParams.caseType = params.caseType
      if (params.createdFrom) queryParams.createdFrom = params.createdFrom
      if (params.createdTo) queryParams.createdTo = params.createdTo

      const response = await apiClient.get<CaseList>("/v1/cases", {
        params: queryParams,
      })

      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async createCase(payload: CreateCaseRequest, signal?: AbortSignal): Promise<Case> {
    try {
      const response = await apiClient.post<Case>("/v1/cases", payload, { signal })
      return response.data
    } catch (error) {
      if (axios.isCancel(error)) throw error
      throw new Error(parseError(error))
    }
  }

  static async updateCase(code: string, payload: UpdateCaseRequest): Promise<Case> {
    try {
      const response = await apiClient.put<Case>(`/v1/cases/${code}`, payload)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getCase(code: string): Promise<Case> {
    try {
      const response = await apiClient.get<Case>(`/v1/cases/${code}`)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getCaseFiles(caseCode: string, params: CaseFilesQueryParams = {}): Promise<CaseFileList> {
    try {
      const { page = 1, size = 10, searchTerm } = params

      const queryParams: Record<string, string | number> = {
        page: page - 1,
        size,
      }

      if (searchTerm) queryParams.searchTerm = searchTerm

      const response = await apiClient.get<CaseFileList>(`/v1/cases/${caseCode}/files`, {
        params: queryParams,
      })

      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getFileDownloadUrl(caseCode: string, fileUid: string): Promise<FileDownloadUrlResponse> {
    try {
      const response = await apiClient.get<FileDownloadUrlResponse>(
        `/v1/cases/${caseCode}/files/${fileUid}/download-url?ignoreLock=true`,
      )
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async downloadFile(caseCode: string, fileUid: string): Promise<FileDownloadUrlResponse> {
    try {
      return await CmsApiService.getFileDownloadUrl(caseCode, fileUid)
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async deleteFile(caseCode: string, fileUid: string): Promise<void> {
    try {
      await apiClient.delete(`/v1/cases/${caseCode}/files/${fileUid}`)
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getFolderContents(
    caseCode: string,
    params: { path?: string; page?: number; size?: number } = {},
  ): Promise<FolderContents> {
    try {
      const { path, page = 1, size = 10 } = params

      const queryParams: Record<string, string | number> = {
        page: page - 1,
        size,
      }

      if (path) queryParams.path = path

      const response = await apiClient.get<FolderContents>(`/v1/cases/${caseCode}/folders`, {
        params: queryParams,
      })

      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async createFolderZipDownload(caseCode: string, path: string): Promise<ZipFilesBackgroundJobStatusResponse> {
    try {
      const response = await apiClient.post<ZipFilesBackgroundJobStatusResponse>(
        `/v1/cases/${caseCode}/folders/download-zip`,
        { path },
      )
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async deleteFolder(caseCode: string, path: string): Promise<void> {
    try {
      await apiClient.delete(`/v1/cases/${caseCode}/folders`, { data: { path } })
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async deleteFilesByPaths(caseCode: string, filePaths: string[]): Promise<void> {
    try {
      await apiClient.delete(`/v1/cases/${caseCode}/files`, { data: { filePaths } })
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getCaseComments(caseCode: string, params: CommentQueryParams = {}): Promise<CommentList> {
    try {
      const { page = 1, size = 10, sort } = params

      const response = await apiClient.get<CommentList>(`/v1/cases/${caseCode}/comments`, {
        params: {
          page: page - 1,
          size,
          sort: sort,
        },
      })

      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getCaseHistory(caseCode: string, params: CaseHistoryQueryParams = {}): Promise<CaseHistoryList> {
    try {
      const { page = 1, size = 50, sort, searchTerm } = params

      const response = await apiClient.get<CaseHistoryList>(`/v1/cases/${caseCode}/history`, {
        params: {
          page: page - 1,
          size,
          sort,
          searchTerm,
        },
      })

      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getCaseApplicationLinks(caseCode: string): Promise<CaseApplicationLinks> {
    try {
      const response = await apiClient.get<CaseApplicationLinks>(`/v1/cases/${caseCode}/application-links`)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async addCaseComment(caseCode: string, comment: CommentInput): Promise<Comment> {
    try {
      const response = await apiClient.post<Comment>(`/v1/cases/${caseCode}/comments`, comment)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async deleteCaseComment(caseCode: string, commentUid: string): Promise<void> {
    try {
      await apiClient.delete(`/v1/cases/${caseCode}/comments/${commentUid}`)
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async deleteCase(code: string): Promise<void> {
    try {
      await apiClient.delete(`/v1/cases/${code}`)
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async lockCase(code: string): Promise<void> {
    try {
      await apiClient.post(`/v1/cases/${code}/lock`)
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async unlockCase(code: string): Promise<void> {
    try {
      await apiClient.delete(`/v1/cases/${code}/lock`)
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async interruptCaseSync(code: string): Promise<void> {
    try {
      await apiClient.delete(`/v1/cases/${code}/sync`)
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async moveCaseFiles(code: string, region: string): Promise<CaseLockState> {
    try {
      const response = await apiClient.post<CaseLockState>(`/v1/cases/${code}/files/move-to-region`, { region })
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getCaseLock(code: string): Promise<CaseLockState> {
    try {
      const response = await apiClient.get<CaseLockState>(`/v1/cases/${code}/lock`)
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async updateCaseStatus(code: string, status: string): Promise<void> {
    try {
      await apiClient.put(`/v1/cases/${code}/status`, { status })
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async createUpload(
    caseCode: string,
    dto: PresignedUrlsRequestDto,
    ignoreLock: boolean = false,
  ): Promise<PresignedUrlResponseDto[]> {
    try {
      const response = await apiClient.post<PresignedUrlResponseDto[]>(
        `/v1/cases/${caseCode}/uploads/presigned-urls`,
        dto,
        {
          params: { ignoreLock },
        },
      )
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async completeUpload(caseCode: string, dto: UploadsCompleteDto, ignoreLock: boolean = false): Promise<void> {
    try {
      await apiClient.post(`/v1/cases/${caseCode}/uploads/complete`, dto, {
        params: { ignoreLock },
      })
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async generatePresignedUrl(caseCode: string, fileName: string): Promise<string> {
    const presignedUrls = await CmsApiService.createUpload(caseCode, { filePaths: [fileName] })
    if (presignedUrls.length) {
      return presignedUrls[0].url
    }
    throw new Error("Failed to generate presigned URL")
  }

  private static async uploadFilesInternal(
    caseCode: string,
    files: File[],
    ignoreLock: boolean = false,
    onProgress?: UploadProgressCallback,
    onUploadStart?: UploadStartCallback,
    pathPrefix: string = "",
  ): Promise<void> {
    const filesMap = new Map<string, File>()
    for (const file of files) {
      const key = pathPrefix ? `${pathPrefix}${file.name}` : file.name
      filesMap.set(key, file)
    }

    const presignedUrls = await CmsApiService.createUpload(
      caseCode,
      {
        filePaths: Array.from(filesMap.keys()),
      },
      ignoreLock,
    )

    const cleanupCancelled = async (filePath: string, uid: string) => {
      try {
        await CmsApiService.deleteFile(caseCode, uid)
      } catch (deleteErr) {
        console.warn(`[CmsApiService] Failed to delete cancelled upload "${filePath}":`, deleteErr)
      }
    }

    const results = await Promise.allSettled(
      presignedUrls.map(async (item) => {
        const file = filesMap.get(item.filePath)
        if (!file) {
          throw new Error(`File not found for path: ${item.filePath}`)
        }

        const controller = new AbortController()
        onUploadStart?.(item.filePath, controller)

        const headers = file.type ? { "Content-Type": file.type } : undefined

        try {
          await axios.put(item.url, file, {
            headers,
            signal: controller.signal,
            onUploadProgress: (event) => {
              if (!onProgress) return
              const total = event.total ?? file.size
              if (!total) return
              const percent = Math.min(100, Math.round((event.loaded / total) * 100))
              onProgress(item.filePath, percent)
            },
          })
        } catch (err) {
          if (axios.isCancel(err)) {
            await cleanupCancelled(item.filePath, item.uid)
            return null
          }
          throw err
        }

        // Race: user clicked cancel right after PUT completed.
        // We registered the abort but axios already resolved — clean up the now-orphan Pending record.
        if (controller.signal.aborted) {
          await cleanupCancelled(item.filePath, item.uid)
          return null
        }

        onProgress?.(item.filePath, 100)
        return item.uid
      }),
    )

    const uploadedUids: string[] = []
    let firstError: unknown = null
    for (const result of results) {
      if (result.status === "fulfilled") {
        if (result.value !== null) uploadedUids.push(result.value)
      } else if (firstError === null) {
        firstError = result.reason
      }
    }

    if (uploadedUids.length > 0) {
      await CmsApiService.completeUpload(caseCode, { uids: uploadedUids }, ignoreLock)
    }

    if (firstError !== null) {
      throw firstError
    }
  }

  static async uploadCaseFilesAndLock(
    caseCode: string,
    files: File[],
    onProgress?: UploadProgressCallback,
    onUploadStart?: UploadStartCallback,
    pathPrefix: string = "",
  ): Promise<void> {
    try {
      await CmsApiService.lockCase(caseCode)
      await CmsApiService.uploadFilesInternal(caseCode, files, false, onProgress, onUploadStart, pathPrefix)
    } catch (error) {
      throw new Error(parseError(error))
    } finally {
      await CmsApiService.unlockCase(caseCode)
    }
  }

  static async uploadCaseFilesWhenLockedByCurrentUser(
    caseCode: string,
    files: File[],
    onProgress?: UploadProgressCallback,
    onUploadStart?: UploadStartCallback,
    pathPrefix: string = "",
  ): Promise<void> {
    try {
      await CmsApiService.uploadFilesInternal(caseCode, files, false, onProgress, onUploadStart, pathPrefix)
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async uploadCaseFilesIgnoringLock(
    caseCode: string,
    files: File[],
    onProgress?: UploadProgressCallback,
    onUploadStart?: UploadStartCallback,
    pathPrefix: string = "",
  ): Promise<void> {
    try {
      await CmsApiService.uploadFilesInternal(caseCode, files, true, onProgress, onUploadStart, pathPrefix)
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async createZipDownload(
    caseCode: string,
    fileOrFolderPaths: string[],
  ): Promise<ZipFilesBackgroundJobStatusResponse> {
    try {
      const response = await apiClient.post<ZipFilesBackgroundJobStatusResponse>(
        `/v1/cases/${caseCode}/files/download-zip`,
        { filePaths: fileOrFolderPaths },
      )
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getZipDownloadStatus(caseCode: string, jobUid: string): Promise<ZipFilesBackgroundJobStatusResponse> {
    try {
      const response = await apiClient.get<ZipFilesBackgroundJobStatusResponse>(
        `/v1/cases/${caseCode}/files/download-zip/${jobUid}`,
      )
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async copyCaseToAccount(caseCode: string, targetAccountUid: string): Promise<Case> {
    try {
      const response = await apiClient.post<Case>(`/v1/cases/${caseCode}/copy`, {
        targetAccountUid,
      })
      return response.data
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async getCaseAccess(caseCode: string): Promise<CaseAccessSubject[]> {
    try {
      const response = await apiClient.get<{ items: CaseAccessSubject[] }>(`/v1/cases/${caseCode}/access`)
      return response.data.items ?? []
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async assignCaseAccess(caseCode: string, request: CaseAccessRequest): Promise<void> {
    try {
      await apiClient.post(`/v1/cases/${caseCode}/access`, request)
    } catch (error) {
      throw new Error(parseError(error))
    }
  }

  static async revokeCaseAccess(caseCode: string, request: CaseAccessRequest): Promise<void> {
    try {
      await apiClient.delete(`/v1/cases/${caseCode}/access`, { data: request })
    } catch (error) {
      throw new Error(parseError(error))
    }
  }
}
