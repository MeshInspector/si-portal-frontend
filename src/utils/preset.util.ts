import type { Configuration, ConfigurationType } from "../types/configuration.ts"
import type { ConfigurationSet, CreateConfigurationSetRequest } from "../types/configuration-set.ts"
import {
  buildUserThemeFile,
  PRESET_UPLOADS,
  type PresetColors,
  type PresetUploadKey,
  USER_THEME,
} from "./customization.util.ts"

export interface Preset {
  uid: string
  name: string
  version: string
  scope: ConfigurationType
  appNames: string[]
  accountUid: string | null
  userUid: string | null
  account: ConfigurationSet["account"]
  owner: ConfigurationSet["user"]
  updatedAt: string
  files: Configuration[]
}

export interface PresetFields {
  name: string
  version: string
  scope: ConfigurationType
  appNames: string[]
}

export const toPreset = (set: ConfigurationSet): Preset => ({
  uid: set.uid,
  name: set.name,
  version: set.version,
  scope: set.type.toUpperCase() as ConfigurationType,
  appNames: set.appNames,
  accountUid: set.accountUid,
  userUid: set.userUid,
  account: set.account,
  owner: set.user,
  updatedAt: set.modifiedAt,
  files: set.configurations,
})

export const toCreateConfigSetRequest = (
  fields: PresetFields,
  target: { accountUid?: string; userUid?: string },
): CreateConfigurationSetRequest => ({
  name: fields.name,
  version: fields.version,
  type: fields.scope,
  appNames: fields.appNames,
  ...(fields.scope === "ACCOUNT" && target.accountUid ? { accountUid: target.accountUid } : {}),
  ...(fields.scope === "USER" && target.userUid ? { userUid: target.userUid } : {}),
})

export const getOnePresetConfigByName = (preset: Preset, configName: string): Configuration | undefined =>
  preset.files.find((file) => file.configName === configName)

export const getAllPresetConfigsByName = (preset: Preset, configName: string): Configuration[] =>
  preset.files.filter((file) => file.configName === configName)

export type PresetUploads = Partial<Record<PresetUploadKey, File>>

export interface ConfigurationFile {
  configName: string
  mimeType: string
  file: File
}

export const toConfigurationFiles = (colors: PresetColors, presetUploads: PresetUploads): ConfigurationFile[] => [
  { configName: USER_THEME.configName, mimeType: USER_THEME.mimeType, file: buildUserThemeFile(colors) },
  ...PRESET_UPLOADS.flatMap((upload) => {
    const file = presetUploads[upload.key]
    return file ? [{ configName: upload.configName, mimeType: upload.mimeType, file }] : []
  }),
]

const downloadSavedConfig = async (config: Configuration): Promise<File> => {
  const response = await fetch(config.downloadUrl)
  if (!response.ok) throw new Error(`Could not read the saved ${config.configName}`)
  return new File([await response.blob()], config.configName, { type: config.mimeType })
}

/**
 * Reads, and downloads when it has to, one file of a preset so it can be uploaded for another app name.
 * @param preset the preset whose saved copy is read when nothing was chosen for that file
 * @param configFiles the files chosen in the form
 */
export const presetFileContent = (preset: Preset, configFiles: ConfigurationFile[]) => {
  const downloads = new Map<string, Promise<File>>()

  return async (configName: string): Promise<File> => {
    const chosen = configFiles.find((file) => file.configName === configName)?.file
    if (chosen) return chosen

    const savedConfig = getOnePresetConfigByName(preset, configName)
    if (!savedConfig) throw new Error(`No ${configName} to upload`)

    let download = downloads.get(configName)
    if (!download) {
      download = downloadSavedConfig(savedConfig)
      downloads.set(configName, download)
    }
    return download
  }
}
