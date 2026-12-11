import { useQuery } from "@tanstack/react-query"
import { useEffect, useState } from "react"

import { ConfigurationSetsApiService } from "../services"
import { DEBOUNCE_TYPING_TIMEOUT } from "../types/constants.ts"
import {
  type AttachmentLibrary,
  attachmentLibrariesOf,
  MANIFEST,
  type Manifest,
  parseManifest,
} from "../utils/manifest.util.ts"
import { getOnePresetConfigByName, type Preset, toPreset } from "../utils/preset.util.ts"

interface LoadedLibraries {
  libraries: AttachmentLibrary[]
  manifest?: Manifest
}

const SOURCE_OPTIONS_PAGE_SIZE = 50

export const usePresetSourceOptions = (enabled: boolean) => {
  const [searchTerm, setSearchTerm] = useState("")
  const [debouncedTerm, setDebouncedTerm] = useState("")

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedTerm(searchTerm), DEBOUNCE_TYPING_TIMEOUT)
    return () => clearTimeout(timer)
  }, [searchTerm])

  const { data, isLoading } = useQuery({
    queryKey: ["preset-source-options", debouncedTerm],
    queryFn: () =>
      ConfigurationSetsApiService.getConfigurationSets({
        searchTerm: debouncedTerm || undefined,
        sort: "version,desc",
        size: SOURCE_OPTIONS_PAGE_SIZE,
      }),
    enabled,
  })

  return { presets: data?.items ?? [], isLoading, searchTerm, setSearchTerm }
}

const librariesOfPreset = async (preset: Preset): Promise<LoadedLibraries> => {
  const config = getOnePresetConfigByName(preset, MANIFEST.configName)
  if (!config) return { libraries: [] }

  const response = await fetch(config.downloadUrl)
  if (!response.ok) throw new Error(`Could not read ${MANIFEST.configName}`)
  const manifest = parseManifest(await response.json())

  // A record whose file the preset does not hold is dropped, since nothing could ever fetch it
  const libraries = attachmentLibrariesOf(manifest).flatMap((library) => {
    const source = preset.files.find((file) => file.configName === library.name)
    return source ? [{ ...library, source, checksum: source.checksum }] : []
  })
  return { libraries, manifest }
}

export const usePresetSource = (preset: Preset | undefined, sourceUid: string | undefined, isEdit: boolean) => {
  // The list endpoint leaves the members out, and those are what a new preset carries forward
  const { data: chosen, isLoading: isLoadingChosen } = useQuery({
    queryKey: ["configuration-set", sourceUid],
    queryFn: () => ConfigurationSetsApiService.getConfigurationSet(sourceUid as string).then(toPreset),
    enabled: !isEdit && Boolean(sourceUid),
  })
  const source = isEdit ? preset : chosen

  const { data, isLoading: isLoadingLibraries } = useQuery({
    queryKey: ["preset-attachment-libraries", source?.uid],
    queryFn: () => librariesOfPreset(source as Preset),
    enabled: Boolean(source),
  })

  const [libraries, setLibrariesState] = useState<AttachmentLibrary[]>([])
  const [isEdited, setIsEdited] = useState(false)
  const [loadedFrom, setLoadedFrom] = useState<string>()
  // Keyed on the preset, not on the query data: a refetch brings fresh presigned urls and would drop edits
  if (data && source && loadedFrom !== source.uid) {
    setLoadedFrom(source.uid)
    setLibrariesState(data.libraries)
    setIsEdited(false)
  }

  return {
    source,
    libraries,
    savedLibraries: data?.libraries ?? [],
    baseManifest: data?.manifest,
    setLibraries: (update: (current: AttachmentLibrary[]) => AttachmentLibrary[]) => {
      setLibrariesState(update)
      setIsEdited(true)
    },
    copyLibraries: () => setLibrariesState(data?.libraries ?? []),
    isEdited,
    isLoading: isLoadingChosen || isLoadingLibraries,
  }
}
