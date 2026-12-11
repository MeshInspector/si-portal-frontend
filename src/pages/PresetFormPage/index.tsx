import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate, useParams, useSearch } from "@tanstack/react-router"
import {
  App as AntApp,
  AutoComplete,
  Button,
  Card,
  Col,
  Form,
  Input,
  Row,
  Segmented,
  Select,
  Skeleton,
  Space,
  Tag,
  Typography,
} from "antd"
import type { UploadFile } from "antd/es/upload/interface"
import { useEffect, useMemo, useState } from "react"

import "./styles.css"
import { useUserPermissions } from "../../contexts/AuthPermissionsContext.tsx"
import { useLatestVersionOptions } from "../../hooks/use-app-versions.hook.ts"
import { useNotifications } from "../../hooks/use-notifications.hook.ts"
import { usePresetSource, usePresetSourceOptions } from "../../hooks/use-preset-source.hook.ts"
import { usePresetSubmit } from "../../hooks/use-preset-submit.hook.ts"
import { ConfigurationSetsApiService } from "../../services"
import { PERMISSION_CODES } from "../../types/auth.ts"
import type { Configuration, ConfigurationType } from "../../types/configuration.ts"
import type { ConfigurationSet } from "../../types/configuration-set.ts"
import {
  CONFIGURATION_TYPE_LABELS,
  CUSTOMIZATION_APPS,
  DEFAULT_PRESET_COLORS,
  PRESET_COLORS,
  PRESET_UPLOADS,
  type PresetColors,
  type PresetUpload,
  type PresetUploadKey,
  parseUserThemeColors,
  USER_THEME,
} from "../../utils/customization.util.ts"
import { formatFullName } from "../../utils/format-value.util.ts"
import { MANIFEST } from "../../utils/manifest.util.ts"
import { getOnePresetConfigByName, type PresetFields, toPreset } from "../../utils/preset.util.ts"
import AccountUidSelector from "../ConfigurationsPage/AccountUidSelector.tsx"
import UserUidSelector from "../ConfigurationsPage/UserUidSelector.tsx"
import AttachmentLibrariesField from "./AttachmentLibrariesField.tsx"
import ColorFields from "./ColorFields.tsx"
import UploadField from "./UploadField.tsx"

const { Title, Text } = Typography

const VERSION_PATTERN = /^\d+\.\d+\.\d+\.\d+$/
const MIN_VERSION = "1.16.0.331"

const isVersionBelow = (version: string, min: string) => {
  const parts = version.split(".").map(Number)
  const minParts = min.split(".").map(Number)
  for (let i = 0; i < minParts.length; i++) {
    if (parts[i] !== minParts[i]) return parts[i] < minParts[i]
  }
  return false
}

type FormValues = {
  name: string
  version: string
  type: ConfigurationType
  appNames: string[]
  colors: PresetColors
}

const normalizeAppNames = (values: string[]): string[] => [
  ...new Set(values.map((value) => value.trim()).filter(Boolean)),
]

const sameAppNames = (chosen: string[] = [], source: string[] = []) =>
  chosen.length === source.length && [...chosen].sort().join() === [...source].sort().join()

type UploadLists = Record<PresetUploadKey, UploadFile[]>

const ownerOf = (set: ConfigurationSet): string =>
  set.user ? formatFullName(set.user.firstName, set.user.lastName) || set.user.email : ""

// Whoever cannot reach another account only ever sees their own, so its name tells them nothing
const scopeLabelOf = (set: ConfigurationSet, showAccount: boolean): string => {
  const scope = set.type.toUpperCase()
  if (scope === "USER") return `User ${ownerOf(set)}`
  if (scope === "ACCOUNT" && showAccount) return `Account ${set.account?.name ?? ""}`
  return CONFIGURATION_TYPE_LABELS[scope] ?? scope
}

const sourceLabel = (set: ConfigurationSet, showAccount: boolean): string =>
  [set.name, scopeLabelOf(set, showAccount).trim(), set.version].filter(Boolean).join(" · ")

const asUploadFile = (upload: PresetUpload, config: Configuration): UploadFile => ({
  uid: config.uid,
  name: upload.label,
  status: "done",
  url: config.downloadUrl,
  type: config.mimeType,
})

const PresetFormPage = () => {
  const { modal } = AntApp.useApp()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { notification } = useNotifications()
  const { hasPermission, hasPermissions, user } = useUserPermissions()
  const params = useParams({ strict: false }) as { uid?: string }
  const search = useSearch({ strict: false }) as { type?: ConfigurationType }
  const uid = params.uid
  const isEdit = Boolean(uid)

  const [form] = Form.useForm<FormValues>()
  const [uploads, setUploads] = useState<Partial<UploadLists>>({})
  const [uploadsToCopy, setUploadsToCopy] = useState<Partial<Record<PresetUploadKey, Configuration>>>({})
  const [restoredFrom, setRestoredFrom] = useState<Partial<Record<"colors" | "appNames", string>>>({})
  // The uid each section was filled from, so a refetch of the same preset does not overwrite edits
  const [appliedSource, setAppliedSource] = useState<Partial<Record<"fields" | "colors", string>>>({})
  const [editedFields, setEditedFields] = useState<Set<string>>(new Set())
  const markEdited = (...names: string[]) => setEditedFields((current) => new Set([...current, ...names]))
  const [targetAccountUid, setTargetAccountUid] = useState<string | undefined>(user.accountUid || undefined)
  const [targetUserUid, setTargetUserUid] = useState<string | undefined>(user.userUid || undefined)
  const [targetError, setTargetError] = useState<string | null>(null)
  const [sourceUid, setSourceUid] = useState<string>()
  const [pickedSource, setPickedSource] = useState<{ value: string; label: string }>()

  const { submit, submitEdit, isSubmitting, percent } = usePresetSubmit()

  const isRootAdmin = hasPermission(PERMISSION_CODES.ROOT_ADMIN)
  const canSeeOtherAccounts = hasPermissions(PERMISSION_CODES.ROOT_ADMIN, PERMISSION_CODES.MANAGE_SUB_ACCOUNTS)
  const canManageAccount = hasPermissions(PERMISSION_CODES.ROOT_ADMIN, PERMISSION_CODES.ACCOUNT_ADMIN)

  const typeOptions = useMemo(() => {
    const options: { value: ConfigurationType; label: string }[] = []
    if (isRootAdmin) options.push({ value: "DEFAULT", label: CONFIGURATION_TYPE_LABELS.DEFAULT })
    if (canManageAccount) options.push({ value: "ACCOUNT", label: CONFIGURATION_TYPE_LABELS.ACCOUNT })
    options.push({ value: "USER", label: CONFIGURATION_TYPE_LABELS.USER })
    return options
  }, [isRootAdmin, canManageAccount])

  const requestedType = search.type && typeOptions.some((option) => option.value === search.type) ? search.type : null
  const defaultType: ConfigurationType = requestedType ?? (canManageAccount ? "ACCOUNT" : "USER")
  const selectedType = Form.useWatch("type", form) ?? defaultType
  const chosenColors = Form.useWatch("colors", form)
  const chosenAppNames = Form.useWatch("appNames", form)
  const versionOptions = useLatestVersionOptions(chosenAppNames ?? [])

  const { data: preset, isLoading } = useQuery({
    queryKey: ["configuration-set", uid],
    queryFn: () => ConfigurationSetsApiService.getConfigurationSet(uid as string).then(toPreset),
    enabled: isEdit,
  })

  const resolveTargetUid = (type: ConfigurationType): string | undefined => {
    if (type === "DEFAULT") return undefined
    if (type === "ACCOUNT") return isRootAdmin ? targetAccountUid : user.accountUid
    return isRootAdmin ? targetUserUid : user.userUid
  }

  const {
    presets: sourcePresets,
    isLoading: isLoadingSourceOptions,
    searchTerm: sourceSearchTerm,
    setSearchTerm: setSourceSearchTerm,
  } = usePresetSourceOptions(!isEdit)

  // The picked preset stays in the list while a search narrows it, so the field keeps showing its name
  const sourceOptions = useMemo(() => {
    const found = sourcePresets.map((set) => ({ value: set.uid, label: sourceLabel(set, canSeeOtherAccounts) }))
    return pickedSource && !found.some((option) => option.value === pickedSource.value)
      ? [pickedSource, ...found]
      : found
  }, [sourcePresets, pickedSource, canSeeOtherAccounts])

  const {
    source,
    libraries,
    savedLibraries,
    baseManifest,
    setLibraries,
    copyLibraries,
    isEdited: librariesEdited,
    isLoading: isLoadingLibraries,
  } = usePresetSource(preset, sourceUid, isEdit)

  const sourceConfigs = useMemo(
    () =>
      Object.fromEntries(
        PRESET_UPLOADS.flatMap((upload) => {
          const config = source && getOnePresetConfigByName(source, upload.configName)
          return config ? [[upload.key, config]] : []
        }),
      ) as Partial<Record<PresetUploadKey, Configuration>>,
    [source],
  )

  const savedFiles: UploadLists = useMemo(
    () =>
      Object.fromEntries(
        PRESET_UPLOADS.map((upload) => {
          const config = isEdit ? sourceConfigs[upload.key] : undefined
          const file: UploadFile[] = config
            ? [{ uid: config.uid, name: upload.label, status: "done", url: config.downloadUrl, type: config.mimeType }]
            : []
          return [upload.key, file]
        }),
      ) as UploadLists,
    [sourceConfigs, isEdit],
  )

  const listFor = (key: PresetUploadKey) => uploads[key] ?? savedFiles[key]
  const chosenFile = (key: PresetUploadKey) => listFor(key)[0]?.originFileObj as File | undefined

  const userThemeConfig = source && getOnePresetConfigByName(source, USER_THEME.configName)

  const { data: sourceColors, isLoading: isLoadingColors } = useQuery({
    queryKey: ["configuration-set-user-theme", userThemeConfig?.uid],
    queryFn: async () => {
      const response = await fetch(userThemeConfig?.downloadUrl as string)
      if (!response.ok) throw new Error(`Could not read ${USER_THEME.configName}`)
      return parseUserThemeColors(await response.json())
    },
    enabled: Boolean(userThemeConfig?.downloadUrl),
  })

  useEffect(() => {
    if (!preset) return
    form.setFieldsValue({
      name: preset.name,
      version: preset.version,
      type: preset.scope,
      appNames: preset.appNames,
    })
    setTargetAccountUid(preset.accountUid ?? undefined)
    setTargetUserUid(preset.userUid ?? undefined)
  }, [preset, form])

  useEffect(() => {
    if (!isEdit) return
    form.setFieldsValue({ colors: sourceColors ?? DEFAULT_PRESET_COLORS })
  }, [isEdit, sourceColors, form])

  useEffect(() => {
    if (isEdit || !source || appliedSource.fields === source.uid) return
    setAppliedSource((current) => ({ ...current, fields: source.uid }))
    form.setFieldsValue({ appNames: source.appNames })
    setUploadsToCopy(sourceConfigs)
    setUploads(
      Object.fromEntries(
        PRESET_UPLOADS.map((upload) => {
          const config = sourceConfigs[upload.key]
          return [upload.key, config ? [asUploadFile(upload, config)] : []]
        }),
      ) as UploadLists,
    )
    setRestoredFrom((current) => ({ ...current, appNames: source.version }))
    setEditedFields((current) => new Set([...current].filter((field) => field !== "appNames")))
    // A source without a theme leaves no colors to copy, so the previous source's must not stay behind
    if (!userThemeConfig) {
      form.setFieldsValue({ colors: DEFAULT_PRESET_COLORS })
      setRestoredFrom((current) => ({ ...current, colors: undefined }))
    }
  }, [isEdit, source, sourceConfigs, userThemeConfig, appliedSource.fields, form])

  useEffect(() => {
    if (isEdit || !source || !sourceColors || appliedSource.colors === source.uid) return
    setAppliedSource((current) => ({ ...current, colors: source.uid }))
    form.setFieldsValue({ colors: sourceColors })
    setRestoredFrom((current) => ({ ...current, colors: source.version }))
    setEditedFields((current) => new Set([...current].filter((field) => field !== "colors")))
  }, [isEdit, source, sourceColors, appliedSource.colors, form])

  const accountPrefill = useMemo(() => {
    if (!targetAccountUid) return undefined
    // The set carries its own account, so another account's preset shows a name rather than a uid.
    if (preset?.account && preset.account.uid === targetAccountUid) {
      return { uid: targetAccountUid, label: preset.account.name }
    }
    if (targetAccountUid === user.accountUid && user.accountName) {
      return { uid: targetAccountUid, label: user.accountName }
    }
    return undefined
  }, [targetAccountUid, preset, user.accountUid, user.accountName])

  const userPrefill = useMemo(() => {
    if (!targetUserUid) return undefined
    if (preset?.owner && preset.owner.uid === targetUserUid) {
      const name = formatFullName(preset.owner.firstName, preset.owner.lastName)
      return { uid: targetUserUid, label: name || preset.owner.email }
    }
    if (targetUserUid === user.userUid) {
      const name = formatFullName(user.firstName, user.lastName)
      return { uid: targetUserUid, label: name || user.userEmail || user.username }
    }
    return undefined
  }, [targetUserUid, preset, user])

  // Copied, not referenced, so the new preset outlives the one it came from
  const filesToCopy: Configuration[] = useMemo(() => {
    if (isEdit || !source) return []
    const rewritten = new Set([
      MANIFEST.configName,
      USER_THEME.configName,
      ...PRESET_UPLOADS.map(({ configName }) => configName),
      ...savedLibraries.map(({ name }) => name),
    ])
    const byConfigName = new Map<string, Configuration>()
    for (const file of source.files) {
      if (!rewritten.has(file.configName)) byConfigName.set(file.configName, file)
    }
    return [...byConfigName.values()]
  }, [isEdit, source, savedLibraries])

  const carriedFrom = isEdit ? undefined : source?.version
  const colorsCopyable =
    Boolean(sourceColors) && !PRESET_COLORS.every(({ key }) => chosenColors?.[key] === sourceColors?.[key])
  const appNamesCopyable = Boolean(source) && !sameAppNames(chosenAppNames, source?.appNames)
  const uploadCopyable = (key: PresetUploadKey) => uploadsToCopy[key]?.uid !== sourceConfigs[key]?.uid
  const librariesCopyable = savedLibraries.length > 0 && libraries !== savedLibraries
  const hasChanges = editedFields.size > 0 || Object.keys(uploads).length > 0 || librariesEdited

  const copyAppNames = () => {
    form.setFieldsValue({ appNames: source?.appNames ?? [] })
    setRestoredFrom((current) => ({ ...current, appNames: carriedFrom }))
    setEditedFields((current) => new Set([...current].filter((field) => field !== "appNames")))
  }

  const copyColors = () => {
    form.setFieldsValue({ colors: sourceColors ?? DEFAULT_PRESET_COLORS })
    setRestoredFrom((current) => ({ ...current, colors: carriedFrom }))
    setEditedFields((current) => new Set([...current].filter((field) => field !== "colors")))
  }

  const copyUpload = (upload: PresetUpload) => {
    const config = sourceConfigs[upload.key]
    if (!config) return
    setUploads((current) => ({ ...current, [upload.key]: [asUploadFile(upload, config)] }))
    setUploadsToCopy((current) => ({ ...current, [upload.key]: config }))
  }

  const changeUpload = (key: PresetUploadKey, list: UploadFile[]) => {
    setUploads((current) => ({ ...current, [key]: list }))
    setUploadsToCopy((current) => {
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  const removedUploads = PRESET_UPLOADS.filter(({ key }) => savedFiles[key].length && uploads[key]?.length === 0).map(
    ({ key }) => key,
  )

  const rejectFile = (message: string) => notification.error(new Error(message), "File not accepted")

  const closeForm = () => navigate({ to: "/configurations", search: { tab: "presets" } })

  const deleteMutation = useMutation({
    mutationFn: () => ConfigurationSetsApiService.deleteConfigurationSet(uid as string),
    onSuccess: () => {
      notification.success("Preset deleted")
      queryClient.invalidateQueries({ queryKey: ["configuration-sets"] })
      closeForm()
    },
    onError: (error) => notification.error(error as Error, "Failed to delete preset"),
  })

  const handleDelete = () => {
    modal.confirm({
      title: "Delete preset",
      content: "This deletes the preset and every configuration in it. Are you sure?",
      okText: "Yes",
      okButtonProps: { danger: true },
      cancelText: "No",
      onOk: () => deleteMutation.mutateAsync(),
    })
  }

  const handleSubmit = async (values: FormValues) => {
    const fields: PresetFields = {
      name: values.name.trim(),
      version: values.version.trim(),
      scope: values.type,
      appNames: normalizeAppNames(values.appNames),
    }
    const chosen = Object.fromEntries(PRESET_UPLOADS.map(({ key }) => [key, chosenFile(key)]))

    try {
      if (isEdit && preset) {
        await submitEdit({
          preset,
          fields,
          colors: values.colors,
          uploads: chosen,
          colorsEdited: editedFields.has("colors"),
          removedUploads: removedUploads,
          libraries,
          savedLibraries,
          baseManifest,
        })
        notification.success("Preset updated")
      } else {
        const targetUid = resolveTargetUid(values.type)
        if (values.type !== "DEFAULT" && !targetUid) {
          setTargetError(`Please select a target ${values.type === "ACCOUNT" ? "account" : "user"}`)
          return
        }
        setTargetError(null)
        await submit({
          fields,
          target: { accountUid: targetUid, userUid: targetUid },
          colors: values.colors,
          uploads: chosen,
          configurationsToCopy: [...PRESET_UPLOADS.flatMap(({ key }) => uploadsToCopy[key] ?? []), ...filesToCopy],
          libraries,
          baseManifest,
        })
        notification.success("Preset created")
      }
      queryClient.invalidateQueries({ queryKey: ["configuration-sets"] })
      closeForm()
    } catch (error) {
      notification.error(error as Error, isEdit ? "Failed to update preset" : "Failed to create preset")
    }
  }

  const isLoadingSource = isLoading || isLoadingColors
  const isLoadingPreset = isEdit && isLoadingSource
  const showAccountSelector = isRootAdmin && selectedType === "ACCOUNT"
  const showUserSelector = isRootAdmin && selectedType === "USER"

  return (
    <>
      <Row className="preset-page-row" justify="center">
        <Col xs={24} md={22} lg={18} xl={14} className="preset-page-col">
          <Card
            classNames={{ root: "preset-page-card", header: "preset-page-header", body: "preset-page-body" }}
            title={
              <div className="preset-page-heading">
                <Title level={4} className="preset-page-title">
                  {isEdit ? "Edit preset" : "Create preset"}
                </Title>
                <Text type="secondary" className="preset-page-subtitle">
                  Set branding and assets for an account or a specific user.
                </Text>
              </div>
            }
          >
            {isLoadingPreset ? (
              <>
                <Skeleton active title={false} paragraph={{ rows: 3, width: ["100%", "100%", "60%"] }} />
                <Skeleton active title={false} paragraph={{ rows: 4, width: ["100%", "100%", "100%", "100%"] }} />
                <Skeleton active title={false} paragraph={{ rows: 2, width: ["48%", "48%"] }} />
              </>
            ) : (
              <Form<FormValues>
                form={form}
                layout="vertical"
                disabled={isSubmitting}
                initialValues={{ type: defaultType, colors: DEFAULT_PRESET_COLORS, appNames: [] }}
                onFinish={handleSubmit}
                onValuesChange={(changed) => markEdited(...Object.keys(changed))}
              >
                <Row gutter={16}>
                  <Col xs={24} md={12}>
                    <Form.Item
                      name="name"
                      label="Preset Name"
                      rules={[{ required: true, message: "Preset name is required" }]}
                    >
                      <Input placeholder="Add Name" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12}>
                    <Form.Item
                      name="version"
                      label="Version"
                      rules={[
                        { required: true, message: "Version is required" },
                        { pattern: VERSION_PATTERN, message: `Use four parts, e.g. ${MIN_VERSION}` },
                        {
                          validator: (_, value?: string) =>
                            !isEdit &&
                            value &&
                            VERSION_PATTERN.test(value.trim()) &&
                            isVersionBelow(value.trim(), MIN_VERSION)
                              ? Promise.reject(new Error(`Version cannot be lower than ${MIN_VERSION}`))
                              : Promise.resolve(),
                        },
                      ]}
                    >
                      <AutoComplete
                        options={versionOptions}
                        showSearch={{ filterOption: false }}
                        placeholder={MIN_VERSION}
                        disabled={isEdit}
                      />
                    </Form.Item>
                  </Col>
                </Row>

                <Row gutter={16}>
                  <Col xs={24} md={12}>
                    <Form.Item name="type" label="Type">
                      <Segmented options={typeOptions} disabled={isEdit} block />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12}>
                    <Form.Item
                      name="appNames"
                      className="preset-app-names"
                      label={
                        <>
                          App
                          {restoredFrom.appNames && !editedFields.has("appNames") && (
                            <Tag variant="filled" className="preset-label-tag">
                              from {restoredFrom.appNames}
                            </Tag>
                          )}
                          {carriedFrom && appNamesCopyable && (
                            <Button
                              type="link"
                              size="small"
                              className="preset-section-action preset-label-action"
                              disabled={isSubmitting}
                              onClick={copyAppNames}
                            >
                              Copy from {carriedFrom}
                            </Button>
                          )}
                        </>
                      }
                      rules={[
                        {
                          validator: (_, value: string[] = []) =>
                            normalizeAppNames(value).length > 0
                              ? Promise.resolve()
                              : Promise.reject(new Error("Pick an app or type its name")),
                        },
                      ]}
                    >
                      <Select
                        mode="tags"
                        tokenSeparators={[","]}
                        placeholder="Select or type app names"
                        disabled={isEdit}
                        options={CUSTOMIZATION_APPS.map(({ value, label }) => ({ value, label }))}
                      />
                    </Form.Item>
                  </Col>
                </Row>

                {!isEdit && (
                  <Form.Item label="Copy from">
                    <Select
                      showSearch={{
                        filterOption: false,
                        searchValue: sourceSearchTerm,
                        onSearch: setSourceSearchTerm,
                      }}
                      placeholder="Search presets by name"
                      loading={isLoadingSourceOptions}
                      value={sourceUid}
                      onChange={(value: string) => {
                        setSourceUid(value)
                        setPickedSource(sourceOptions.find((option) => option.value === value))
                      }}
                      options={sourceOptions}
                    />
                  </Form.Item>
                )}

                {showAccountSelector && (
                  <Form.Item label="Account" validateStatus={targetError ? "error" : undefined} help={targetError}>
                    <AccountUidSelector
                      value={targetAccountUid}
                      prefilledOption={accountPrefill}
                      onSelect={setTargetAccountUid}
                      onClear={() => setTargetAccountUid(undefined)}
                    />
                  </Form.Item>
                )}
                {showUserSelector && (
                  <Form.Item label="User" validateStatus={targetError ? "error" : undefined} help={targetError}>
                    <UserUidSelector
                      value={targetUserUid}
                      prefilledOption={userPrefill}
                      onSelect={setTargetUserUid}
                      onClear={() => setTargetUserUid(undefined)}
                    />
                  </Form.Item>
                )}

                <div className="preset-section-header">
                  <div className="preset-section-label">
                    Main Colors
                    {restoredFrom.colors && !editedFields.has("colors") && (
                      <Tag variant="filled">from {restoredFrom.colors}</Tag>
                    )}
                  </div>
                  <Space size={12}>
                    {carriedFrom && colorsCopyable && (
                      <Button
                        type="link"
                        size="small"
                        className="preset-section-action"
                        disabled={isSubmitting}
                        onClick={copyColors}
                      >
                        Copy from {carriedFrom}
                      </Button>
                    )}
                    <Button
                      type="link"
                      size="small"
                      className="preset-section-action"
                      disabled={isSubmitting}
                      onClick={() => {
                        form.setFieldsValue({ colors: DEFAULT_PRESET_COLORS })
                        markEdited("colors")
                      }}
                    >
                      Reset to defaults
                    </Button>
                  </Space>
                </div>
                <ColorFields />

                <Row gutter={10} className="preset-uploads">
                  {PRESET_UPLOADS.map((upload) => (
                    <Col xs={24} md={12} key={upload.key}>
                      <UploadField
                        upload={upload}
                        saved={isEdit ? savedFiles[upload.key] : []}
                        value={listFor(upload.key)}
                        restoredFrom={uploadsToCopy[upload.key]?.version}
                        carriedFrom={sourceConfigs[upload.key] ? carriedFrom : undefined}
                        onCopy={uploadCopyable(upload.key) ? () => copyUpload(upload) : undefined}
                        onChange={(list) => changeUpload(upload.key, list)}
                        onError={rejectFile}
                        disabled={isSubmitting}
                      />
                    </Col>
                  ))}
                </Row>

                <div className="preset-uploads">
                  <AttachmentLibrariesField
                    libraries={libraries}
                    presetVersion={preset?.version}
                    carriedFrom={carriedFrom}
                    onCopy={librariesCopyable ? copyLibraries : undefined}
                    onChange={setLibraries}
                    onError={rejectFile}
                    disabled={isSubmitting}
                    loading={isLoadingLibraries}
                  />
                </div>

                <div className="preset-page-footer">
                  {isEdit && (
                    <Button
                      danger
                      className="preset-delete-button"
                      loading={deleteMutation.isPending}
                      onClick={handleDelete}
                    >
                      Delete
                    </Button>
                  )}
                  <Space>
                    <Button onClick={closeForm}>Cancel</Button>
                    <Button
                      type="primary"
                      htmlType="submit"
                      loading={isSubmitting}
                      disabled={isEdit ? !hasChanges : isLoadingSource}
                    >
                      {isSubmitting ? `Saving ${percent}%` : isEdit ? "Save" : "Create"}
                    </Button>
                  </Space>
                </div>
              </Form>
            )}
          </Card>
        </Col>
      </Row>
    </>
  )
}

export default PresetFormPage
