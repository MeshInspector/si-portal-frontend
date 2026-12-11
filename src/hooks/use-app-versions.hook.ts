import { useQuery } from "@tanstack/react-query"

import { ConfigurationsApiService } from "../services"
import type { AppVersion } from "../types/configuration.ts"
import { CUSTOMIZATION_APPS } from "../utils/customization.util.ts"

const APP_VERSIONS_STALE_TIME = 5 * 60 * 1000

const useAppVersions = (): AppVersion[] => {
  const { data } = useQuery({
    queryKey: ["app-versions"],
    queryFn: () => ConfigurationsApiService.getAppVersions(),
    staleTime: APP_VERSIONS_STALE_TIME,
  })

  return data ?? []
}

const labelOf = (appName: string) =>
  CUSTOMIZATION_APPS.find((app) => app.value.toLowerCase() === appName.toLowerCase())?.label ?? appName

const findApp = (appVersions: AppVersion[], appName?: string) => {
  const name = appName?.trim().toLowerCase()
  return name ? appVersions.find((appVersion) => appVersion.appName.toLowerCase() === name) : undefined
}

export const useLatestVersionOptions = (appNames: (string | undefined)[]) => {
  const appVersions = useAppVersions()

  const chosen = [...new Set(appNames)]
    .map((appName) => findApp(appVersions, appName))
    .filter((appVersion): appVersion is AppVersion => !!appVersion)
  const anyAppNamed = appNames.some((appName) => appName?.trim())
  const shown = chosen.length === 0 && !anyAppNamed ? appVersions : chosen

  const appsByVersion = new Map<string, string[]>()
  for (const { appName, latestVersion } of shown) {
    appsByVersion.set(latestVersion, [...(appsByVersion.get(latestVersion) ?? []), labelOf(appName)])
  }

  return [...appsByVersion].map(([version, apps]) => ({
    value: version,
    label: appsByVersion.size > 1 ? `${version} — latest (${apps.join(", ")})` : `${version} — latest`,
  }))
}
