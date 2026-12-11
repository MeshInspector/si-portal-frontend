import { useState } from "react"

import { ConfigurationSetsApiService, ConfigurationsApiService } from "../services"
import type { Configuration, ConfigurationType } from "../types/configuration.ts"
import { PRESET_UPLOADS, type PresetColors, type PresetUploadKey, USER_THEME } from "../utils/customization.util.ts"
import {
  ATTACHMENT_LIBRARY,
  type AttachmentLibrary,
  buildManifestFile,
  MANIFEST,
  type Manifest,
} from "../utils/manifest.util.ts"
import {
  type ConfigurationFile,
  getAllPresetConfigsByName,
  type Preset,
  type PresetFields,
  type PresetUploads,
  presetFileContent,
  toConfigurationFiles,
  toCreateConfigSetRequest,
  toPreset,
} from "../utils/preset.util.ts"

export interface CreatePresetInput {
  fields: PresetFields
  target: { accountUid?: string; userUid?: string }
  colors: PresetColors
  uploads: PresetUploads
  configurationsToCopy: Configuration[]
  libraries: AttachmentLibrary[]
  baseManifest?: Manifest
}

export interface EditPresetInput {
  preset: Preset
  fields: PresetFields
  colors: PresetColors
  uploads: PresetUploads
  colorsEdited: boolean
  removedUploads: PresetUploadKey[]
  libraries: AttachmentLibrary[]
  savedLibraries: AttachmentLibrary[]
  baseManifest?: Manifest
}

interface ConfigurationToSave {
  configName: string
  mimeType: string
  appName: string
  replaces?: Configuration
}

interface LibraryTarget {
  setUid: string
  version: string
  scope: ConfigurationType
  appNames: string[]
  members: Configuration[]
}

const planEdit = (
  { preset, fields, colorsEdited, removedUploads }: EditPresetInput,
  files: ConfigurationFile[],
): { configNamesToDelete: string[]; configurationsToSave: ConfigurationToSave[] } => {
  const changedConfigs = new Set(files.map(({ configName }) => configName))
  if (!colorsEdited) changedConfigs.delete(USER_THEME.configName)

  const configNamesToDelete: string[] = PRESET_UPLOADS.filter((upload) => removedUploads.includes(upload.key)).map(
    (upload) => upload.configName,
  )

  const configurationsToSave: ConfigurationToSave[] = []
  for (const { configName, mimeType } of [USER_THEME, ...PRESET_UPLOADS]) {
    if (configNamesToDelete.includes(configName)) continue

    const savedConfigs = getAllPresetConfigsByName(preset, configName)
    const chosen = files.some((file) => file.configName === configName)

    for (const appName of fields.appNames) {
      const appConfig = savedConfigs.find((config) => config.appName === appName)
      if (appConfig) {
        if (changedConfigs.has(configName))
          configurationsToSave.push({ configName, mimeType, appName, replaces: appConfig })
      } else if (chosen || savedConfigs.length) {
        configurationsToSave.push({ configName, mimeType, appName })
      }
    }
  }
  return { configNamesToDelete, configurationsToSave }
}

const upsertConfiguration = async (
  toSave: ConfigurationToSave,
  file: File,
  fields: PresetFields,
  presetUid: string,
) => {
  const { configName, mimeType, appName, replaces } = toSave
  if (replaces) {
    await ConfigurationsApiService.updateConfiguration(replaces.uid, file, mimeType)
    return
  }
  await ConfigurationsApiService.createConfiguration(
    { appName, configName, version: fields.version, mimeType, type: fields.scope, configurationSetUid: presetUid },
    file,
  )
}

const memberFor = (target: LibraryTarget, configName: string, appName: string) =>
  target.members.find((member) => member.configName === configName && member.appName === appName)

/** Returns the libraries with the checksums the service computed, which is what the manifest records. */
const saveLibraries = async (
  libraries: AttachmentLibrary[],
  target: LibraryTarget,
  step: () => void,
): Promise<AttachmentLibrary[]> => {
  const saved: AttachmentLibrary[] = []
  for (const library of libraries) {
    let { checksum } = library
    for (const appName of target.appNames) {
      const member = memberFor(target, library.name, appName)
      if (library.file) {
        const stored = member
          ? await ConfigurationsApiService.updateConfiguration(member.uid, library.file, ATTACHMENT_LIBRARY.mimeType)
          : await ConfigurationsApiService.createConfiguration(
              {
                appName,
                configName: library.name,
                version: target.version,
                mimeType: ATTACHMENT_LIBRARY.mimeType,
                type: target.scope,
                configurationSetUid: target.setUid,
              },
              library.file,
            )
        checksum = stored.checksum
      } else if (!member && library.source) {
        // An archive already on the service is copied there, never downloaded and sent back
        const stored = await ConfigurationsApiService.copyConfiguration(library.source.uid, {
          appName,
          configurationSetUid: target.setUid,
        })
        checksum = stored.checksum
      }
      step()
    }
    saved.push({ ...library, checksum })
  }
  return saved
}

const saveManifest = async (
  libraries: AttachmentLibrary[],
  baseManifest: Manifest | undefined,
  target: LibraryTarget,
  step: () => void,
) => {
  const file = buildManifestFile(libraries, baseManifest)
  for (const appName of target.appNames) {
    const member = memberFor(target, MANIFEST.configName, appName)
    if (member) {
      await ConfigurationsApiService.updateConfiguration(member.uid, file, MANIFEST.mimeType)
    } else {
      await ConfigurationsApiService.createConfiguration(
        {
          appName,
          configName: MANIFEST.configName,
          version: target.version,
          mimeType: MANIFEST.mimeType,
          type: target.scope,
          configurationSetUid: target.setUid,
        },
        file,
      )
    }
    step()
  }
}

const needsManifest = (libraries: AttachmentLibrary[], target: LibraryTarget) =>
  libraries.length > 0 || target.members.some((member) => member.configName === MANIFEST.configName)

export const usePresetSubmit = () => {
  const [percent, setPercent] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const progress = (totalSteps: number) => {
    let currentStep = 0
    return () => {
      currentStep += 1
      setPercent(Math.round((currentStep / totalSteps) * 100))
    }
  }

  const submit = async ({
    fields,
    target,
    colors,
    uploads,
    configurationsToCopy,
    libraries,
    baseManifest,
  }: CreatePresetInput) => {
    setIsSubmitting(true)
    setPercent(0)
    try {
      const configFiles = toConfigurationFiles(colors, uploads)
      const createdConfigSet = await ConfigurationSetsApiService.createConfigurationSet(
        toCreateConfigSetRequest(fields, target),
      )
      const libraryTarget: LibraryTarget = {
        setUid: createdConfigSet.uid,
        version: fields.version,
        scope: fields.scope,
        appNames: fields.appNames,
        members: [],
      }
      const manifestSteps = needsManifest(libraries, libraryTarget) ? fields.appNames.length : 0
      const step = progress(
        fields.appNames.length * (configFiles.length + configurationsToCopy.length + libraries.length) + manifestSteps,
      )

      for (const appName of fields.appNames) {
        for (const { configName, mimeType, file } of configFiles) {
          await ConfigurationsApiService.createConfiguration(
            {
              appName,
              configName,
              version: fields.version,
              mimeType,
              type: fields.scope,
              configurationSetUid: createdConfigSet.uid,
            },
            file,
          )
          step()
        }
        for (const carried of configurationsToCopy) {
          await ConfigurationsApiService.copyConfiguration(carried.uid, {
            appName,
            configurationSetUid: createdConfigSet.uid,
          })
          step()
        }
      }

      const savedLibraries = await saveLibraries(libraries, libraryTarget, step)
      if (manifestSteps) await saveManifest(savedLibraries, baseManifest, libraryTarget, step)

      return toPreset(createdConfigSet)
    } finally {
      setIsSubmitting(false)
    }
  }

  const submitEdit = async (input: EditPresetInput): Promise<void> => {
    const { fields, preset, libraries, savedLibraries, baseManifest } = input
    setIsSubmitting(true)
    setPercent(0)
    try {
      const configFiles = toConfigurationFiles(input.colors, input.uploads)
      const { configNamesToDelete, configurationsToSave } = planEdit(input, configFiles)
      const fileFor = presetFileContent(preset, configFiles)

      const libraryTarget: LibraryTarget = {
        setUid: preset.uid,
        version: preset.version,
        scope: preset.scope,
        appNames: fields.appNames,
        members: preset.files,
      }
      const removedLibraries = savedLibraries.filter(
        (saved) => !libraries.some((library) => library.name === saved.name),
      )
      const manifestSteps = needsManifest(libraries, libraryTarget) ? fields.appNames.length : 0
      const step = progress(
        1 +
          configNamesToDelete.length +
          removedLibraries.length +
          configurationsToSave.length +
          fields.appNames.length * libraries.length +
          manifestSteps,
      )

      await ConfigurationSetsApiService.updateConfigurationSet(preset.uid, {
        name: fields.name,
        appNames: fields.appNames,
      })
      step()

      for (const configName of [...configNamesToDelete, ...removedLibraries.map((library) => library.name)]) {
        await ConfigurationSetsApiService.deleteConfigurationSetMembers(preset.uid, configName)
        step()
      }

      for (const configToSave of configurationsToSave) {
        await upsertConfiguration(configToSave, await fileFor(configToSave.configName), fields, preset.uid)
        step()
      }

      const storedLibraries = await saveLibraries(libraries, libraryTarget, step)
      if (manifestSteps) await saveManifest(storedLibraries, baseManifest, libraryTarget, step)
    } finally {
      setIsSubmitting(false)
    }
  }

  return { submit, submitEdit, isSubmitting, percent }
}
