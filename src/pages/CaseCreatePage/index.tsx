import { PaperClipOutlined } from "@ant-design/icons"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, useNavigate, useSearch } from "@tanstack/react-router"
import { Button, Card, Col, Collapse, Form, Input, Row, Select, Space, Typography, Upload } from "antd"
import type { UploadFile } from "antd/es/upload/interface"
import axios from "axios"
import { useCallback, useEffect, useRef, useState } from "react"

import "./styles.css"
import CaseTypeSelector from "../../components/CaseTypeSelector"
import FullscreenDragOverlay from "../../components/FullscreenDragOverlay"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { AmsApiService, CmsApiService } from "../../services"
import type { Case, CreateCaseRequest, ECaseType } from "../../types/case.ts"
import { MAX_FILE_SIZE_BYTES, MAX_FILE_SIZE_MB } from "../../types/constants.ts"
import { buildRefinedCaseLink } from "../../utils/case-link.util.ts"
import { parseError } from "../../utils/error.util.ts"
import FileList from "./FileList.tsx"

const { Title, Paragraph } = Typography
const { TextArea } = Input

type FormValues = {
  patientFirstName: string
  patientLastName: string
  caseName: string
  doctorFirstName?: string
  doctorLastName?: string
  externalId?: string
  description?: string
  caseType: ECaseType
  region?: string
}

const wrapAsUploadFile = (file: File): UploadFile => ({
  uid: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 8)}`,
  name: file.name,
  size: file.size,
  type: file.type,
  originFileObj: file as UploadFile["originFileObj"],
})

const uniqueFileName = (name: string, taken: Set<string>): string => {
  if (!taken.has(name)) return name
  const dot = name.lastIndexOf(".")
  const base = dot > 0 ? name.slice(0, dot) : name
  const ext = dot > 0 ? name.slice(dot) : ""
  let i = 1
  while (taken.has(`${base} (${i})${ext}`)) i++
  return `${base} (${i})${ext}`
}

const isCancelError = (err: unknown): boolean =>
  axios.isCancel(err) || (err instanceof Error && (err.name === "AbortError" || err.name === "CanceledError"))

const CaseCreatePage = () => {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { refinedCaseCode } = useSearch({ from: "/cases/new" })
  const { notification } = useNotifications()
  const [form] = Form.useForm<FormValues>()
  const [fileList, setFileList] = useState<UploadFile[]>([])
  const [progressMap, setProgressMap] = useState<Record<string, number>>({})
  const [cancelledSet, setCancelledSet] = useState<Set<string>>(new Set())
  const abortControllersRef = useRef<Map<string, AbortController>>(new Map())
  const mutationAbortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    const mutationRef = mutationAbortRef
    const controllersRef = abortControllersRef
    return () => {
      mutationRef.current?.abort()
      for (const controller of controllersRef.current.values()) {
        controller.abort()
      }
      controllersRef.current.clear()
    }
  }, [])

  const isRefinement = !!refinedCaseCode

  const {
    data: refinedCase,
    isLoading: isRefinedCaseLoading,
    error: refinedCaseError,
  } = useQuery<Case>({
    queryKey: ["case", refinedCaseCode],
    queryFn: () => CmsApiService.getCase(refinedCaseCode as string),
    enabled: isRefinement,
  })

  const prefilledFromRef = useRef<string | null>(null)

  useEffect(() => {
    if (!refinedCase || prefilledFromRef.current === refinedCase.code) return
    prefilledFromRef.current = refinedCase.code
    form.setFieldsValue({
      caseName: refinedCase.caseName,
      patientFirstName: refinedCase.patientFirstName,
      patientLastName: refinedCase.patientLastName,
      caseType: (refinedCase.caseType ?? undefined) as ECaseType,
      doctorFirstName: refinedCase.doctorFirstName ?? "",
      doctorLastName: refinedCase.doctorLastName ?? "",
      region: refinedCase.tags?.find((tag) => tag.name === "region")?.value,
    })
  }, [refinedCase, form])

  const { data: accountRegions } = useQuery({
    queryKey: ["account-regions"],
    queryFn: () => AmsApiService.getAccountRegions(),
  })

  const regionOptions = accountRegions?.regions
    .filter((r) => r.isEnabled)
    .map((r) => ({ label: r.name, value: r.region }))

  useEffect(() => {
    if (isRefinement || !accountRegions || form.getFieldValue("region")) return
    form.setFieldsValue({ region: accountRegions.defaultRegion })
  }, [isRefinement, accountRegions, form])

  useEffect(() => {
    if (refinedCaseError) {
      notification.error(refinedCaseError, "Failed to load the original case")
    }
  }, [refinedCaseError, notification])

  const isAwaitingRefinedCase = isRefinement && !refinedCase

  const createMutation = useMutation({
    mutationFn: async (values: FormValues) => {
      const mutationController = new AbortController()
      mutationAbortRef.current = mutationController
      const payload: CreateCaseRequest = {
        caseName: values.caseName.trim(),
        patientFirstName: values.patientFirstName.trim(),
        patientLastName: values.patientLastName.trim(),
        caseType: values.caseType,
        doctorFirstName: values.doctorFirstName?.trim() || undefined,
        doctorLastName: values.doctorLastName?.trim() || undefined,
        description: values.description?.trim() || undefined,
        externalId: values.externalId?.trim() || undefined,
        linkedCases: refinedCaseCode ? [buildRefinedCaseLink(refinedCaseCode)] : undefined,
        tags: !refinedCaseCode && values.region ? [{ name: "region", value: values.region }] : undefined,
      }
      const created = await CmsApiService.createCase(payload, mutationController.signal)
      const files = fileList.map((f) => f.originFileObj as File | undefined).filter((f): f is File => !!f)
      let uploadError: Error | null = null
      if (files.length > 0) {
        setProgressMap(Object.fromEntries(files.map((f) => [f.name, 0])))
        setCancelledSet(new Set())
        abortControllersRef.current.clear()
        try {
          await CmsApiService.uploadCaseFilesIgnoringLock(
            created.code,
            files,
            (filePath, percent) => {
              setProgressMap((prev) => ({ ...prev, [filePath]: percent }))
            },
            (filePath, controller) => {
              abortControllersRef.current.set(filePath, controller)
            },
          )
        } catch (err) {
          if (isCancelError(err) && mutationController.signal.aborted) throw err
          uploadError = err as Error
        } finally {
          abortControllersRef.current.clear()
        }
      }
      return { case: created, uploadError }
    },
    onSuccess: ({ case: created, uploadError }) => {
      queryClient.invalidateQueries({ queryKey: ["cases"] })
      if (refinedCaseCode) {
        queryClient.invalidateQueries({ queryKey: ["case", refinedCaseCode] })
      }
      if (uploadError) {
        notification.warning(
          `${isRefinement ? "Refinement" : "Case"} created — some files failed to upload`,
          parseError(uploadError),
        )
      } else {
        notification.success(`${isRefinement ? "Refinement" : "Case"} created successfully`)
      }
      navigate({ to: "/cases/$code", params: { code: created.code } })
    },
    onError: (err) => {
      if (isCancelError(err)) return
      notification.error(err as Error, `Failed to create ${isRefinement ? "refinement" : "case"}`)
    },
    onSettled: () => {
      mutationAbortRef.current = null
    },
  })

  const isPending = createMutation.isPending
  const isFinalizing =
    isPending &&
    fileList.length > 0 &&
    Object.keys(progressMap).length > 0 &&
    fileList.every((f) => cancelledSet.has(f.uid) || progressMap[f.name] === 100)

  const addFiles = useCallback(
    (incoming: File[]) => {
      if (incoming.length === 0) return
      const accepted: File[] = []
      const oversized: string[] = []
      for (const file of incoming) {
        if (file.size > MAX_FILE_SIZE_BYTES) {
          oversized.push(file.name)
        } else {
          accepted.push(file)
        }
      }
      if (oversized.length > 0) {
        notification.warning(`Skipped ${oversized.length} file(s) over ${MAX_FILE_SIZE_MB} MB`, oversized.join(", "))
      }
      if (accepted.length === 0) return
      setFileList((prev) => {
        // Exact duplicates (same name + size) replace the existing row.
        const exactKeys = new Set(accepted.map((f) => `${f.name}::${f.size}`))
        const kept = prev.filter((f) => !exactKeys.has(`${f.name}::${f.size}`))
        const usedNames = new Set(kept.map((f) => f.name))
        const renamed: { from: string; to: string }[] = []

        const additions = accepted.map((file) => {
          if (!usedNames.has(file.name)) {
            usedNames.add(file.name)
            return wrapAsUploadFile(file)
          }
          const nextName = uniqueFileName(file.name, usedNames)
          usedNames.add(nextName)
          renamed.push({ from: file.name, to: nextName })
          const renamedFile = new File([file], nextName, {
            type: file.type,
            lastModified: file.lastModified,
          })
          return wrapAsUploadFile(renamedFile)
        })

        if (renamed.length > 0) {
          console.warn(
            "[CaseCreatePage] Renamed files to avoid name collisions:",
            renamed.map((r) => `"${r.from}" → "${r.to}"`).join(", "),
          )
        }

        return [...kept, ...additions]
      })
    },
    [notification],
  )

  const handleCancelUpload = (file: UploadFile) => {
    const controller = abortControllersRef.current.get(file.name)
    if (controller) {
      controller.abort()
      abortControllersRef.current.delete(file.name)
    }
    setCancelledSet((prev) => {
      if (prev.has(file.uid)) return prev
      const next = new Set(prev)
      next.add(file.uid)
      return next
    })
  }

  const handleRemove = (file: UploadFile) => {
    const percent = progressMap[file.name]
    const isCancelled = cancelledSet.has(file.uid)
    // Already uploaded — file is registered server-side, can't be "unsent".
    if (!isCancelled && percent === 100) return

    const controller = abortControllersRef.current.get(file.name)
    if (controller) {
      controller.abort()
      abortControllersRef.current.delete(file.name)
    }
    setFileList((prev) => prev.filter((item) => item.uid !== file.uid))
    setProgressMap((prev) => {
      if (!(file.name in prev)) return prev
      const { [file.name]: _removed, ...rest } = prev
      return rest
    })
    setCancelledSet((prev) => {
      if (!prev.has(file.uid)) return prev
      const next = new Set(prev)
      next.delete(file.uid)
      return next
    })
  }

  const handleSubmit = (values: FormValues) => {
    createMutation.mutate(values)
  }

  const handleCancel = () => {
    if (refinedCaseCode) {
      navigate({ to: "/cases/$code", params: { code: refinedCaseCode } })
    } else {
      navigate({ to: "/cases" })
    }
  }

  return (
    <>
      <FullscreenDragOverlay disabled={isPending} onDrop={addFiles} hint="Release to attach to the case" />
      <Row className="case-create-row">
        <Col span={24}>
          <Card
            classNames={{
              root: "case-create-container page-card",
              body: "page-card-body",
            }}
            title={
              <Row justify="start" align="middle">
                <Title level={3} className="page-card-title">
                  {isRefinement ? (
                    <>
                      <span>Create Refinement for </span>
                      <Link to="/cases/$code" params={{ code: refinedCaseCode as string }}>
                        {refinedCaseCode}
                      </Link>
                    </>
                  ) : (
                    "Create Case"
                  )}
                </Title>
              </Row>
            }
          >
            <Form<FormValues> form={form} layout="vertical" onFinish={handleSubmit}>
              {isRefinement && (
                <Paragraph type="secondary" className="case-create-refinement-hint">
                  Case name, patient, product and region are inherited from the original case and cannot be changed.
                </Paragraph>
              )}
              <Form.Item
                name="caseName"
                label="Case Name"
                normalize={(value: string) => value?.trimStart()}
                rules={[
                  { required: true, message: "Case name is required" },
                  { whitespace: true, message: "Case name cannot be blank" },
                ]}
              >
                <Input placeholder="Enter Case Name" disabled={isPending || isRefinement} readOnly={isRefinement} />
              </Form.Item>
              <Form.Item label="Patient" required>
                <Row gutter={[16, 16]}>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      name="patientFirstName"
                      normalize={(value: string) => value?.trimStart()}
                      rules={[
                        { required: true, message: "Patient first name is required" },
                        { whitespace: true, message: "Patient first name cannot be blank" },
                      ]}
                      style={{ marginBottom: 0 }}
                    >
                      <Input
                        placeholder="First name"
                        aria-label="Patient first name"
                        disabled={isPending || isRefinement}
                        readOnly={isRefinement}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      name="patientLastName"
                      normalize={(value: string) => value?.trimStart()}
                      rules={[
                        { required: true, message: "Patient last name is required" },
                        { whitespace: true, message: "Patient last name cannot be blank" },
                      ]}
                      style={{ marginBottom: 0 }}
                    >
                      <Input
                        placeholder="Last name"
                        aria-label="Patient last name"
                        disabled={isPending || isRefinement}
                        readOnly={isRefinement}
                      />
                    </Form.Item>
                  </Col>
                </Row>
              </Form.Item>
              <Form.Item name="description" label="Comment">
                <TextArea
                  placeholder="Optional notes about the case"
                  autoSize={{ minRows: 3, maxRows: 6 }}
                  disabled={isPending}
                />
              </Form.Item>
              <Collapse
                ghost
                expandIconPlacement="start"
                className="case-create-details"
                defaultActiveKey={isRefinement ? ["details"] : undefined}
                items={[
                  {
                    key: "details",
                    label: "Add more info",
                    forceRender: true,
                    children: (
                      <>
                        <Form.Item label="Doctor">
                          <Row gutter={[16, 16]}>
                            <Col xs={24} sm={12}>
                              <Form.Item
                                name="doctorFirstName"
                                normalize={(value: string) => value?.trimStart()}
                                style={{ marginBottom: 0 }}
                              >
                                <Input placeholder="First name" aria-label="Doctor first name" disabled={isPending} />
                              </Form.Item>
                            </Col>
                            <Col xs={24} sm={12}>
                              <Form.Item
                                name="doctorLastName"
                                normalize={(value: string) => value?.trimStart()}
                                style={{ marginBottom: 0 }}
                              >
                                <Input placeholder="Last name" aria-label="Doctor last name" disabled={isPending} />
                              </Form.Item>
                            </Col>
                          </Row>
                        </Form.Item>
                        <Form.Item name="externalId" label="External ID" style={{ marginBottom: 0 }}>
                          <Input placeholder="Optional reference from your system" disabled={isPending} />
                        </Form.Item>
                      </>
                    ),
                  },
                ]}
              />
              <Form.Item
                name="caseType"
                label="Product"
                rules={[{ required: !isRefinement, message: "Product is required" }]}
              >
                <CaseTypeSelector disabled={isPending || isRefinement} />
              </Form.Item>
              {regionOptions && regionOptions.length > 1 && (
                <Form.Item name="region" label="Region">
                  <Select
                    placeholder="Select region"
                    options={regionOptions}
                    disabled={isPending || isRefinement}
                  />
                </Form.Item>
              )}
              <Form.Item label="Files">
                <div className="files-field">
                  <div className="files-field__toolbar">
                    <Upload
                      multiple
                      showUploadList={false}
                      beforeUpload={(file) => {
                        addFiles([file as File])
                        return false
                      }}
                      disabled={isPending}
                    >
                      <Button icon={<PaperClipOutlined />} disabled={isPending}>
                        Add files
                      </Button>
                    </Upload>
                    <span className="files-field__hint">or drag files anywhere on this page</span>
                  </div>
                  <FileList
                    files={fileList}
                    progressMap={progressMap}
                    cancelledSet={cancelledSet}
                    onCancel={handleCancelUpload}
                    onRemove={handleRemove}
                    disabled={isPending}
                  />
                </div>
              </Form.Item>
              <Space wrap className="case-create-footer">
                <Button onClick={handleCancel} disabled={isPending}>
                  Cancel
                </Button>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={isPending || isRefinedCaseLoading}
                  disabled={isAwaitingRefinedCase}
                  aria-live="polite"
                >
                  {isFinalizing ? "Almost done…" : "Create"}
                </Button>
              </Space>
            </Form>
          </Card>
        </Col>
      </Row>
    </>
  )
}

export default CaseCreatePage
