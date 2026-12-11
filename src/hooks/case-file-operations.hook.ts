import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { App as AntApp } from "antd"
import type { TableRowSelection } from "antd/es/table/interface"
import type React from "react"
import { useCallback, useEffect, useState } from "react"
import { CmsApiService } from "../services"
import type { ZipFilesBackgroundJobStatusResponse } from "../services/cms-api.service.ts"
import type { CaseLockState } from "../types/case.ts"
import {
  type CaseFile,
  type CaseFileList,
  ECaseFileStatus,
  EFolderItemType,
  EUploadType,
  type FolderContents,
  type FolderItem,
} from "../types/case-file.ts"
import { triggerFileDownload } from "../utils/download.util.ts"
import { parseError } from "../utils/error.util.ts"
import { useNotifications } from "./use-notifications.hook.ts"

const ZIP_POLL_INTERVAL = 1000
const ZIP_POLL_TIMEOUT = 5 * 60 * 1000

interface UseCaseFileOperationsParams {
  caseCode: string
  currentPath: string
  currentPage: number
  pageSize: number
  keyword: string
}

export function useCaseFileOperations({
  caseCode,
  currentPath,
  currentPage,
  pageSize,
  keyword,
}: UseCaseFileOperationsParams) {
  const { message } = AntApp.useApp()
  const { notification } = useNotifications()
  const queryClient = useQueryClient()
  const isSearchMode = keyword.trim().length > 0

  const [downloadingPaths, setDownloadingPaths] = useState<Set<string>>(new Set())
  const [selectedPaths, setSelectedPaths] = useState<string[]>([])
  const [selectAllFolder, setSelectAllFolder] = useState(false)
  const [isBulkDownloading, setIsBulkDownloading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const folderQuery = useQuery<FolderContents>({
    queryKey: ["folder-contents", caseCode, currentPath, currentPage, pageSize],
    queryFn: () => CmsApiService.getFolderContents(caseCode, { path: currentPath, page: currentPage, size: pageSize }),
    enabled: !!caseCode && !isSearchMode,
  })

  const searchQuery = useQuery<CaseFileList>({
    queryKey: ["case-files-search", caseCode, keyword, currentPage, pageSize],
    queryFn: () => CmsApiService.getCaseFiles(caseCode, { searchTerm: keyword, page: currentPage, size: pageSize }),
    enabled: !!caseCode && isSearchMode,
  })

  const lockQuery = useQuery<CaseLockState>({
    queryKey: ["case-lock", caseCode],
    queryFn: () => CmsApiService.getCaseLock(caseCode),
    enabled: !!caseCode,
  })

  const items: FolderItem[] = isSearchMode
    ? (searchQuery.data?.data ?? []).map((file: CaseFile) => ({
        type: EFolderItemType.File,
        name: file.key.split("/").pop() || file.key,
        path: file.key,
        status: file.status,
        uid: file.uid,
        createdAt: file.createdAt,
        updatedAt: file.updatedAt,
      }))
    : (folderQuery.data?.data ?? [])

  const totalCount = isSearchMode ? (searchQuery.data?.totalCount ?? 0) : (folderQuery.data?.totalCount ?? 0)
  const isListLoading = isSearchMode ? searchQuery.isLoading : folderQuery.isLoading
  const listError = isSearchMode ? searchQuery.error : folderQuery.error

  useEffect(() => {
    if (listError) {
      notification.error(listError as Error, "Failed to load case files")
    }
  }, [listError, notification])

  const invalidateLists = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["folder-contents", caseCode] })
    await queryClient.invalidateQueries({ queryKey: ["case-files-search", caseCode] })
    await queryClient.invalidateQueries({ queryKey: ["case-history", caseCode] })
  }, [queryClient, caseCode])

  const waitForZipFileComplete = useCallback(
    async (job: ZipFilesBackgroundJobStatusResponse): Promise<string> => {
      const start = Date.now()
      let statusResp = job
      while (true) {
        if (statusResp.status === "COMPLETED") break
        if (statusResp.status === "FAILED") {
          throw new Error("ZIP preparation failed. Please try again later.")
        }
        if (Date.now() - start > ZIP_POLL_TIMEOUT) {
          throw new Error("ZIP preparation timed out")
        }
        await new Promise((res) => setTimeout(res, ZIP_POLL_INTERVAL))
        statusResp = await CmsApiService.getZipDownloadStatus(caseCode, job.jobUid)
      }
      const presignedUrl = statusResp.zipPresignedUrl
      if (!presignedUrl) {
        throw new Error("ZIP URL is missing in response")
      }
      return presignedUrl
    },
    [caseCode],
  )

  // ---- selection ----
  const showExpandBanner = !isSearchMode && !selectAllFolder && totalCount > selectedPaths.length

  const clearSelection = useCallback(() => {
    setSelectedPaths([])
    setSelectAllFolder(false)
  }, [])

  const selectAllInFolder = useCallback(() => setSelectAllFolder(true), [])

  const togglePageSelection = () => {
    if (selectAllFolder) {
      clearSelection()
      return
    }
    const pagePaths = items.map((item) => item.path)
    const pageAllSelected = pagePaths.length > 0 && pagePaths.every((path) => selectedPaths.includes(path))
    if (pageAllSelected) {
      const pageSet = new Set(pagePaths)
      setSelectedPaths((prev) => prev.filter((path) => !pageSet.has(path)))
    } else {
      setSelectedPaths((prev) => Array.from(new Set([...prev, ...pagePaths])))
    }
  }

  const handleSelectionChange = (keys: React.Key[]) => {
    setSelectedPaths(keys as string[])
    if (selectAllFolder) {
      setSelectAllFolder(false)
    }
  }

  const rowSelection: TableRowSelection<FolderItem> = {
    preserveSelectedRowKeys: true,
    columnWidth: 48,
    selectedRowKeys: selectAllFolder ? items.map((item) => item.path) : selectedPaths,
    onChange: handleSelectionChange,
  }

  // ---- download ----
  const downloadItem = async (item: FolderItem) => {
    setDownloadingPaths((prev) => new Set(prev).add(item.path))
    try {
      if (item.type === EFolderItemType.Folder) {
        message.info(`Preparing ZIP for folder "${item.name}"`)
        const job = await CmsApiService.createFolderZipDownload(caseCode, item.path)
        const url = await waitForZipFileComplete(job)
        await triggerFileDownload(url, `${item.name || "folder"}.zip`)
        message.success("ZIP archive is ready. Download started.")
        return
      }
      if (item.status === ECaseFileStatus.Pending) {
        message.warning(`Cannot download files with '${ECaseFileStatus.Pending}' status`)
        return
      }
      const downloadUrlData = await CmsApiService.downloadFile(caseCode, item.uid as string)
      const fileName = downloadUrlData.filePath.split("/").pop() || item.name
      await triggerFileDownload(downloadUrlData.url, fileName)
      message.success("Successfully initiated download")
    } catch (error) {
      notification.error(error as Error, "Failed to download")
    } finally {
      setDownloadingPaths((prev) => {
        const next = new Set(prev)
        next.delete(item.path)
        return next
      })
    }
  }

  const bulkDownload = async () => {
    if (!selectAllFolder && selectedPaths.length === 0) {
      message.warning("Please select items to download")
      return
    }
    setIsBulkDownloading(true)
    try {
      if (selectAllFolder) {
        message.info("Preparing ZIP for all files")
        const job = await CmsApiService.createFolderZipDownload(caseCode, currentPath)
        const url = await waitForZipFileComplete(job)
        await triggerFileDownload(url, "files.zip")
        message.success("ZIP archive is ready. Download started.")
        return
      }
      const pendingPaths = new Set(
        items.filter((item) => item.status === ECaseFileStatus.Pending).map((item) => item.path),
      )
      const paths = selectedPaths.filter((path) => !pendingPaths.has(path))
      if (paths.length === 0) {
        message.warning(`Cannot download items with '${ECaseFileStatus.Pending}' status`)
        return
      }
      if (paths.length === 1) {
        const single = items.find((item) => item.path === paths[0])
        if (single?.type === EFolderItemType.File && single.uid) {
          const data = await CmsApiService.downloadFile(caseCode, single.uid)
          const fileName = data.filePath.split("/").pop() || single.name
          await triggerFileDownload(data.url, fileName)
          message.success("Successfully initiated download")
          return
        }
      }
      message.info(`Preparing ZIP for ${paths.length} item(s)`)
      const job = await CmsApiService.createZipDownload(caseCode, paths)
      const url = await waitForZipFileComplete(job)
      await triggerFileDownload(url, "files.zip")
      message.success("ZIP archive is ready. Download started.")
    } catch (error) {
      notification.error(error as Error, "Failed to download")
    } finally {
      setIsBulkDownloading(false)
    }
  }

  // ---- delete ----
  const deleteItem = async (item: FolderItem) => {
    try {
      if (item.type === EFolderItemType.Folder) {
        await CmsApiService.deleteFolder(caseCode, item.path)
      } else {
        await CmsApiService.deleteFile(caseCode, item.uid as string)
      }
      await invalidateLists()
      message.success(`Successfully deleted "${item.name}"`)
    } catch (error) {
      notification.error(error as Error, "Failed to delete")
    }
  }

  const bulkDelete = async () => {
    if (!selectAllFolder && selectedPaths.length === 0) {
      message.warning("Please select items to delete")
      return
    }
    try {
      if (selectAllFolder) {
        await CmsApiService.deleteFolder(caseCode, currentPath)
      } else {
        await CmsApiService.deleteFilesByPaths(caseCode, selectedPaths)
      }
      await invalidateLists()
      clearSelection()
      message.success("Deleted successfully")
    } catch (error) {
      notification.error(error as Error, "Failed to delete")
    }
  }

  // ---- upload ----
  const uploadMutation = useMutation({
    mutationFn: ({ files, uploadType, pathPrefix }: { files: File[]; uploadType: EUploadType; pathPrefix: string }) => {
      switch (uploadType) {
        case EUploadType.WithLock:
          return CmsApiService.uploadCaseFilesAndLock(caseCode, files, undefined, undefined, pathPrefix)
        case EUploadType.ForCurrentUserLock:
          return CmsApiService.uploadCaseFilesWhenLockedByCurrentUser(caseCode, files, undefined, undefined, pathPrefix)
        case EUploadType.IgnoreLock:
          return CmsApiService.uploadCaseFilesIgnoringLock(caseCode, files, undefined, undefined, pathPrefix)
      }
    },
    onSuccess: async () => {
      message.success("Files uploaded successfully")
      setUploadError(null)
      await invalidateLists()
    },
    onError: (error) => {
      const errorMessage = parseError(error)
      setUploadError(errorMessage)
      notification.error(new Error(errorMessage), "Failed to upload files")
    },
  })

  const uploadFiles = async (files: File[]) => {
    const lock = lockQuery.data
    let uploadType: EUploadType
    if (!lock || !lock.isLocked) {
      uploadType = EUploadType.WithLock
    } else if (lock.isAlreadyLockedByCurrentUser) {
      uploadType = EUploadType.ForCurrentUserLock
    } else {
      uploadType = EUploadType.IgnoreLock
    }
    await uploadMutation.mutateAsync({ files, uploadType, pathPrefix: currentPath })
  }

  const clearUploadError = () => setUploadError(null)

  return {
    notify: notification,
    items,
    totalCount,
    isListLoading,
    isLockDataLoading: lockQuery.isLoading,
    selectedPaths,
    selectAllFolder,
    rowSelection,
    showExpandBanner,
    selectAllInFolder,
    clearSelection,
    togglePageSelection,
    downloadingPaths,
    isBulkDownloading,
    downloadItem,
    bulkDownload,
    deleteItem,
    bulkDelete,
    uploadFiles,
    isUploading: uploadMutation.isPending,
    uploadError,
    clearUploadError,
  }
}
