import type { Configuration } from "../types/configuration.ts"

export const MANIFEST = { configName: "manifest.json", mimeType: "application/json" } as const

export const ATTACHMENT_LIBRARY = { mimeType: "application/zip", accept: ".zip" } as const

const MANIFEST_TYPE = "Manifest"
const ATTACHMENT_LIBRARY_TYPE = "LibraryAttachments"

export const DEFAULT_LIBRARY_VERSION = 1

interface ManifestRecord {
  description: string
  checksum?: string
  type: string
  version: number
}

export interface Manifest {
  files: Record<string, ManifestRecord>
}

export interface AttachmentLibrary {
  name: string
  version: number
  checksum?: string
  file?: File
  source?: Configuration
}

export const parseManifest = (raw: unknown): Manifest => {
  const files = (raw as Manifest | null)?.files
  return { files: files && typeof files === "object" ? files : {} }
}

export const attachmentLibrariesOf = (manifest: Manifest): AttachmentLibrary[] =>
  Object.entries(manifest.files)
    .filter(([, record]) => record.type === ATTACHMENT_LIBRARY_TYPE)
    .map(([name, record]) => ({
      name,
      version: record.version || DEFAULT_LIBRARY_VERSION,
      checksum: record.checksum,
    }))

export const buildManifestFile = (libraries: AttachmentLibrary[], base?: Manifest): File => {
  // Only the attachment records are ours to rewrite; the teeth libraries and the rest stay as they were
  const untouched = Object.entries(base?.files ?? {}).filter(
    ([name, record]) => record.type !== ATTACHMENT_LIBRARY_TYPE && name !== MANIFEST.configName,
  )
  const manifest: Manifest = {
    files: {
      ...Object.fromEntries(untouched),
      [MANIFEST.configName]: { description: "", type: MANIFEST_TYPE, version: DEFAULT_LIBRARY_VERSION },
      ...Object.fromEntries(
        libraries.map((library) => [
          library.name,
          {
            description: "",
            checksum: library.checksum ?? "",
            type: ATTACHMENT_LIBRARY_TYPE,
            version: library.version,
          },
        ]),
      ),
    },
  }
  return new File([JSON.stringify(manifest, null, 2)], MANIFEST.configName, { type: MANIFEST.mimeType })
}
