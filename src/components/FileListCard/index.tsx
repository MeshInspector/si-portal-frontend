import { DeleteOutlined, DownloadOutlined, InboxOutlined, UploadOutlined } from "@ant-design/icons"
import { useNavigate, useParams, useSearch } from "@tanstack/react-router"
import {
  Alert,
  App as AntApp,
  Breadcrumb,
  Button,
  Checkbox,
  ConfigProvider,
  Empty,
  Grid,
  Image,
  Input,
  Modal,
  Popconfirm,
  Space,
  Spin,
  Table,
  type TablePaginationConfig,
  Tag,
  theme,
  Upload,
} from "antd"
import type { Breakpoint } from "antd/es/_util/responsiveObserver"
import type { UploadFile } from "antd/es/upload/interface"
import type React from "react"
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react"
import { useCaseFileOperations } from "../../hooks/case-file-operations.hook.ts"
import { CmsApiService } from "../../services"
import { EFolderItemType, type FolderItem } from "../../types/case-file"
import { getItemStatusColor, getItemStatusLabel } from "../../utils/case-file-status.util"
import { formatDateTime, formatFileSize } from "../../utils/format-value.util.ts"
import { MOBILE_CARDS_TABLE_CLASS, withMobileLabels } from "../../utils/mobile-table.util.ts"
import { FileIcon, FolderIcon, ImageFileIcon, Model3dIcon } from "../FileTypeIcons"
import TableSkeleton from "../TableSkeleton/TableSkeleton"
import "./styles.css"

const MeshViewer = lazy(() => import("../MeshViewer"))

import type { MeshFormat } from "../MeshViewer/constants.ts"

const TYPING_DEBOUNCE_TIMEOUT = 500
const STL_EXT = /\.stl$/i
const PLY_EXT = /\.ply$/i
const IMAGE_EXT = /\.(webp|jpg|jpeg|png)$/i

type PreviewKind = "image" | MeshFormat

interface CaseFileSearch {
  path?: string
  page?: number
  size?: number
  q?: string
}

function detectPreviewKind(path: string): PreviewKind | null {
  if (IMAGE_EXT.test(path)) return "image"
  if (STL_EXT.test(path)) return "stl"
  if (PLY_EXT.test(path)) return "ply"
  return null
}

interface FileListCardProps {
  caseCode: string
}

const FileListCard: React.FC<FileListCardProps> = ({ caseCode }) => {
  const { message } = AntApp.useApp()
  const { token } = theme.useToken()
  const screens = Grid.useBreakpoint()
  const compactActions = !screens.md
  const navigate = useNavigate()
  const params = useParams({ strict: false })
  const search = useSearch({ strict: false }) as unknown as CaseFileSearch

  const currentPath = search.path ?? ""
  const currentPage = search.page ?? 1
  const pageSize = search.size ?? 10
  const keyword = search.q ?? ""
  const isSearchMode = keyword.trim().length > 0

  const {
    notify,
    items,
    totalCount,
    isListLoading,
    isLockDataLoading,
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
    isUploading,
    uploadError,
    clearUploadError,
  } = useCaseFileOperations({ caseCode, currentPath, currentPage, pageSize, keyword })

  const hasSelection = selectAllFolder || selectedPaths.length > 0
  const pageAllSelected = items.length > 0 && items.every((item) => selectedPaths.includes(item.path))
  const masterChecked = selectAllFolder || pageAllSelected
  const selectAllScope = currentPath ? "this folder" : "this case"

  const [inputValue, setInputValue] = useState<string>(keyword)

  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewKind, setPreviewKind] = useState<PreviewKind | null>(null)
  const [previewName, setPreviewName] = useState<string | null>(null)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [isPreviewLoading, setIsPreviewLoading] = useState(false)
  const openedUidRef = useRef<string | null>(null)
  const previewRequestIdRef = useRef(0)

  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)
  const [uploadFileList, setUploadFileList] = useState<UploadFile[]>([])

  const updateSearch = useCallback(
    (updates: Partial<CaseFileSearch>) => {
      if ("path" in updates || "q" in updates) {
        clearSelection()
      }
      navigate({
        to: "/cases/$code",
        params: { code: caseCode },
        search: (prev) => ({ ...prev, ...updates }),
      })
    },
    [navigate, caseCode, clearSelection],
  )

  useEffect(() => {
    setInputValue(keyword)
  }, [keyword])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (inputValue !== keyword) {
        updateSearch({ q: inputValue || undefined, page: 1 })
      }
    }, TYPING_DEBOUNCE_TIMEOUT)
    return () => clearTimeout(timer)
  }, [inputValue, keyword, updateSearch])

  const handleTableChange = (pagination: TablePaginationConfig) => {
    updateSearch({ page: pagination.current as number, size: pagination.pageSize as number })
  }

  const handleOpenFolder = (item: FolderItem) => {
    updateSearch({ path: item.path, page: 1 })
  }

  const handleUploadConfirm = async () => {
    const files = uploadFileList.map((f) => f.originFileObj as File | undefined).filter((f): f is File => !!f)
    if (files.length === 0) {
      message.warning("Please select files to upload")
      return
    }
    try {
      await uploadFiles(files)
      setIsUploadModalOpen(false)
      setUploadFileList([])
    } catch {
      // Error is surfaced via uploadError and a notification in the hook
    }
  }

  const handleUploadCancel = () => {
    setIsUploadModalOpen(false)
    setUploadFileList([])
    clearUploadError()
  }

  const loadFilePreview = useCallback(
    async (fileUid: string) => {
      const reqId = ++previewRequestIdRef.current
      try {
        setIsPreviewLoading(true)
        setPreviewUrl(null)
        const { filePath, url } = await CmsApiService.getFileDownloadUrl(caseCode, fileUid)
        if (reqId !== previewRequestIdRef.current) return

        const kind = detectPreviewKind(filePath || url)
        if (!kind) {
          notify.error(new Error("Unsupported file type"), "Cannot preview this file")
          openedUidRef.current = null
          setIsPreviewLoading(false)
          setIsPreviewOpen(false)
          await navigate({ to: "/cases/$code", params: { code: caseCode }, search: (prev) => prev, replace: true })
          return
        }
        setPreviewKind(kind)
        setPreviewName(filePath?.split("/").pop() || filePath || null)

        if (kind === "image") {
          const img = new window.Image()
          img.onload = () => {
            if (reqId !== previewRequestIdRef.current) return
            setPreviewUrl(url)
            setIsPreviewLoading(false)
          }
          img.onerror = () => {
            if (reqId !== previewRequestIdRef.current) return
            console.error("Failed to load image preview")
            setIsPreviewLoading(false)
            setPreviewUrl(null)
            notify.error(new Error("Failed to load image preview"), "Failed to load image preview")
            setIsPreviewOpen(false)
          }
          img.src = url
        } else {
          setPreviewUrl(url)
          setIsPreviewLoading(false)
        }
      } catch (e) {
        if (reqId !== previewRequestIdRef.current) return
        console.error(e)
        setIsPreviewLoading(false)
        setPreviewUrl(null)
        notify.error(e as Error, "Failed to load preview")
        setIsPreviewOpen(false)
      }
    },
    [caseCode, notify, navigate],
  )

  const handlePreviewOpen = useCallback(
    (fileUid: string) => {
      openedUidRef.current = fileUid
      setPreviewUrl(null)
      setPreviewKind(null)
      setPreviewName(null)
      setIsPreviewLoading(true)
      setIsPreviewOpen(true)
      loadFilePreview(fileUid).catch(console.error)
      navigate({
        to: "/cases/$code/preview/$fileUid",
        params: { code: caseCode, fileUid },
        search: (prev) => prev,
        replace: true,
      })
    },
    [caseCode, loadFilePreview, navigate],
  )

  const handlePreviewClose = async () => {
    openedUidRef.current = null
    previewRequestIdRef.current++ // invalidate any in-flight load
    setIsPreviewOpen(false)
    setPreviewUrl(null)
    setPreviewKind(null)
    setPreviewName(null)
    setIsPreviewLoading(false)
    await navigate({ to: "/cases/$code", params: { code: caseCode }, search: (prev) => prev, replace: true })
  }

  // Open Preview by url
  useEffect(() => {
    const fileUid = params.fileUid as string
    if (!fileUid) {
      openedUidRef.current = null
      return
    }
    if (openedUidRef.current === fileUid) return
    handlePreviewOpen(fileUid)
  }, [params.fileUid, handlePreviewOpen])

  const segments = currentPath.split("/").filter(Boolean)
  const breadcrumbItems = isSearchMode
    ? [{ title: "Search results" }]
    : [
        segments.length === 0
          ? { title: "Files" }
          : {
              title: "Files",
              className: "filelistcard-crumb-link",
              onClick: () => updateSearch({ path: undefined, page: 1 }),
            },
        ...segments.map((seg, idx) => {
          const prefix = `${segments.slice(0, idx + 1).join("/")}/`
          const isLast = idx === segments.length - 1
          return isLast
            ? { title: seg }
            : {
                title: seg,
                className: "filelistcard-crumb-link",
                onClick: () => updateSearch({ path: prefix, page: 1 }),
              }
        }),
      ]

  const columns = [
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
      render: (name: string, record: FolderItem) => {
        if (record.type === EFolderItemType.Folder) {
          return (
            <button type="button" className="filelistcard-folder-cell" onClick={() => handleOpenFolder(record)}>
              <FolderIcon className="filelistcard-row-icon" />
              <span className="filelistcard-name-text">
                <span className="filelistcard-name-title">{name}</span>
                <span className="filelistcard-name-sub">Click to open</span>
              </span>
            </button>
          )
        }
        const isImage = IMAGE_EXT.test(record.path)
        const isModel = STL_EXT.test(record.path) || PLY_EXT.test(record.path)
        const isPreviewable = isImage || isModel
        return (
          <span className="filelistcard-name-cell">
            {isImage ? (
              <ImageFileIcon className="filelistcard-row-icon" />
            ) : isModel ? (
              <Model3dIcon className="filelistcard-row-icon" />
            ) : (
              <FileIcon className="filelistcard-row-icon" />
            )}
            {isPreviewable && record.uid ? (
              <Button
                type="link"
                className="filelistcard-name-link"
                onClick={() => handlePreviewOpen(record.uid as string)}
              >
                {name}
              </Button>
            ) : (
              <span className="filelistcard-name-title">{name}</span>
            )}
          </span>
        )
      },
      responsive: ["xs", "sm", "md", "lg", "xl", "xxl"] as Breakpoint[],
      ellipsis: true,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status: string) => <Tag color={getItemStatusColor(status)}>{getItemStatusLabel(status)}</Tag>,
      responsive: ["xs", "sm", "md", "lg", "xl", "xxl"] as Breakpoint[],
    },
    {
      title: "Created at",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date: string | undefined) => (date ? formatDateTime(date) : "-"),
      responsive: ["md", "lg", "xl", "xxl"] as Breakpoint[],
    },
    {
      title: "Updated at",
      dataIndex: "updatedAt",
      key: "updatedAt",
      render: (date: string | undefined) => (date ? formatDateTime(date) : "-"),
      responsive: ["md", "lg", "xl", "xxl"] as Breakpoint[],
    },
    {
      title: "Size",
      dataIndex: "fileSize",
      key: "fileSize",
      render: (size: number | undefined, record: FolderItem) =>
        record.type === EFolderItemType.File && typeof size === "number" ? formatFileSize(size) : "-",
      responsive: ["sm", "md", "lg", "xl", "xxl"] as Breakpoint[],
    },
    {
      title: "",
      dataIndex: "",
      key: "actions",
      width: compactActions ? 100 : 250,
      align: "right" as const,
      render: (_: unknown, record: FolderItem) => (
        <Space>
          <Button
            icon={<DownloadOutlined />}
            loading={downloadingPaths.has(record.path)}
            title={compactActions ? "Download" : undefined}
            onClick={() => downloadItem(record)}
          >
            {compactActions ? null : "Download"}
          </Button>
          <Popconfirm
            title={record.type === EFolderItemType.Folder ? "Delete folder" : "Delete file"}
            description={`Are you sure you want to delete "${record.name}"?`}
            onConfirm={() => deleteItem(record)}
            okText="Yes"
            cancelText="No"
            okButtonProps={{ danger: true }}
          >
            <Button icon={<DeleteOutlined />} danger title={compactActions ? "Delete" : undefined}>
              {compactActions ? null : "Delete"}
            </Button>
          </Popconfirm>
        </Space>
      ),
      responsive: ["xs", "sm", "md", "lg", "xl", "xxl"] as Breakpoint[],
    },
  ]

  return (
    <>
      <div className="filelistcard-panel">
        <div className="filelistcard-header">
          <Breadcrumb className="filelistcard-breadcrumb" items={breadcrumbItems} />
          <Space>
            <Input
              placeholder="Filter by keyword"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              allowClear
            />
            <Button icon={<UploadOutlined />} onClick={() => setIsUploadModalOpen(true)}>
              Upload
            </Button>
          </Space>
        </div>
        <div className="filelistcard-table-wrap">
          {hasSelection && (
            <div className="filelistcard-selection-bar" style={{ background: token.colorPrimaryBg }}>
              <div className="filelistcard-selection-info">
                <Checkbox
                  checked={masterChecked}
                  indeterminate={hasSelection && !masterChecked}
                  onChange={togglePageSelection}
                  title={masterChecked ? "Clear selection" : "Select all on this page"}
                />
                <span className="filelistcard-selection-count" style={{ color: token.colorText }}>
                  {selectAllFolder ? `All ${totalCount} items selected` : `${selectedPaths.length} selected`}
                </span>
                {showExpandBanner && (
                  <Button type="link" size="small" className="filelistcard-select-action" onClick={selectAllInFolder}>
                    Select all {totalCount} in {selectAllScope}
                  </Button>
                )}
              </div>
              <Space>
                <Button icon={<DownloadOutlined />} loading={isBulkDownloading} onClick={bulkDownload}>
                  {selectAllFolder ? `Download all ${totalCount}` : `Download (${selectedPaths.length})`}
                </Button>
                <Popconfirm
                  title={selectAllFolder ? "Delete all items" : "Delete files"}
                  description={
                    selectAllFolder
                      ? `Are you sure you want to delete all ${totalCount} items in ${selectAllScope}?`
                      : `Are you sure you want to delete ${selectedPaths.length} selected item(s)?`
                  }
                  onConfirm={bulkDelete}
                  okText="Yes"
                  cancelText="No"
                  okButtonProps={{ danger: true }}
                >
                  <Button icon={<DeleteOutlined />} danger>
                    {selectAllFolder ? `Delete all ${totalCount}` : `Delete (${selectedPaths.length})`}
                  </Button>
                </Popconfirm>
              </Space>
            </div>
          )}
          {isListLoading || isLockDataLoading ? (
            <TableSkeleton columns={columns} rowCount={5} />
          ) : (
            <ConfigProvider
              theme={{
                components: {
                  Table: {
                    rowSelectedBg: "var(--color-sidebar-button-bg)",
                    rowSelectedHoverBg:
                      "color-mix(in srgb, var(--color-sidebar-button-bg) 92%, var(--color-text-primary) 8%)",
                  },
                },
              }}
            >
              <Table<FolderItem>
                className={`filelistcard-table ${MOBILE_CARDS_TABLE_CLASS}`}
                dataSource={items}
                columns={withMobileLabels(columns)}
                rowKey="path"
                rowSelection={rowSelection}
                pagination={{
                  current: currentPage,
                  pageSize: pageSize,
                  total: totalCount,
                  showSizeChanger: true,
                  showQuickJumper: true,
                  showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} items`,
                  pageSizeOptions: ["10", "20", "50", "100"],
                }}
                onChange={handleTableChange}
                scroll={{ x: "max-content" }}
                locale={{
                  emptyText: <Empty description={isSearchMode ? "No files found" : "This folder is empty"} />,
                }}
              />
            </ConfigProvider>
          )}
        </div>
      </div>

      <Modal
        open={isPreviewOpen}
        footer={null}
        title={previewName ? `Preview: ${previewName}` : "Preview"}
        width={previewKind === "stl" || previewKind === "ply" ? 900 : undefined}
        closable={{
          onClose: handlePreviewClose,
        }}
      >
        {isPreviewLoading || !previewUrl ? (
          <div className="filelistcard-preview-loading">
            <Spin />
          </div>
        ) : previewKind === "stl" || previewKind === "ply" ? (
          <Suspense
            fallback={
              <div className="filelistcard-preview-loading">
                <Spin />
              </div>
            }
          >
            <MeshViewer url={previewUrl} format={previewKind} />
          </Suspense>
        ) : (
          <Image src={previewUrl} className="filelistcard-preview-image" preview={false} />
        )}
      </Modal>
      <Modal
        open={isUploadModalOpen}
        onCancel={handleUploadCancel}
        title="Upload Files"
        footer={[
          <Button key="cancel" onClick={handleUploadCancel}>
            Cancel
          </Button>,
          <Button
            key="upload"
            type="primary"
            onClick={handleUploadConfirm}
            disabled={uploadFileList.length === 0}
            loading={isUploading}
          >
            Upload
          </Button>,
        ]}
      >
        {uploadError && (
          <Alert
            title="Upload failed"
            description={uploadError}
            type="error"
            showIcon
            closable={{
              onClose: clearUploadError,
            }}
            className="filelistuploader-alert"
          />
        )}
        <Upload.Dragger
          multiple
          fileList={uploadFileList}
          beforeUpload={() => false}
          onChange={({ fileList }) => {
            setUploadFileList(fileList as UploadFile[])
            clearUploadError()
          }}
        >
          <p className="ant-upload-drag-icon">
            <InboxOutlined />
          </p>
          <p className="ant-upload-text">Click or drag file to this area to select</p>
          <p className="ant-upload-hint">You can add multiple files.</p>
        </Upload.Dragger>
      </Modal>
    </>
  )
}

export default FileListCard
