import { Button, Checkbox, Col, ConfigProvider, Input, Row, Select, theme } from "antd"
import { useEffect, useState } from "react"

import { CONFIGURATION_TYPE_LABELS } from "../../utils/customization.util.ts"
import AccountUidSelector from "./AccountUidSelector.tsx"
import { STRATEGY_OPTIONS } from "./effective-shared.tsx"
import UserUidSelector from "./UserUidSelector.tsx"
import VersionFilter from "./VersionFilter.tsx"

export type TabKey = "presets" | "configurations" | "effective"

export interface FilterValues {
  searchTerm?: string
  scope?: string
  showAll?: boolean
  accountUid?: string
  userUid?: string
  versionMin?: string
  versionMax?: string
  strategy?: string
  targetAccountUid?: string
  targetUserUid?: string
}

export type FilterPatch = Record<string, string | number | boolean | undefined>

interface ConfigurationFiltersProps {
  tab: TabKey
  values: FilterValues
  isRootAdmin: boolean
  onChange: (patch: FilterPatch) => void
}

const SEARCH_PLACEHOLDER: Record<TabKey, string> = {
  presets: "Search by preset name...",
  configurations: "Search by app or config name...",
  effective: "Search by app or config name...",
}

/**
 * Every filter the page offers, in one bar above the table. The three tabs differ only in which
 * target params they use and which extra control they add, so the rules live here rather than
 * being spread across the page and the tab bar.
 */
const ConfigurationFilters = ({ tab, values, isRootAdmin, onChange }: ConfigurationFiltersProps) => {
  // antd paints the filled variant with the fill tokens; tinting them primary here makes a filled
  // filter read as loudly as the version button next to it, and only inside this bar. alias.js
  // derives four more tokens from those two, so they are pinned back or disabled controls and
  // dropdown hovers turn primary as well.
  // The box holds what is being typed, which is not yet a filter. Clearing the filters, or
  // landing on a tab that carries a different term, has to put the box back in step.
  const [draftSearch, setDraftSearch] = useState(values.searchTerm ?? "")
  useEffect(() => setDraftSearch(values.searchTerm ?? ""), [values.searchTerm])

  const { token } = theme.useToken()
  const filledTheme = {
    token: {
      colorFillTertiary: token.colorPrimaryBg,
      colorFillSecondary: token.colorPrimaryBgHover,
      colorBgContainerDisabled: token.colorBgContainerDisabled,
      colorFillContent: token.colorFillContent,
      colorBgTextHover: token.colorBgTextHover,
      controlItemBgHover: token.controlItemBgHover,
    },
  }

  const isScoped = tab !== "effective"
  const showAll = values.showAll === true && isRootAdmin

  // Effective resolves a configuration *for* somebody, so its account and user are the target of
  // the resolution, not the owner of a row — different params, same controls.
  const accountKey = isScoped ? "accountUid" : "targetAccountUid"
  const userKey = isScoped ? "userUid" : "targetUserUid"
  const accountUid = isScoped ? values.accountUid : values.targetAccountUid
  const userUid = isScoped ? values.userUid : values.targetUserUid

  const scopeOptions = (isRootAdmin ? ["DEFAULT", "ACCOUNT", "USER"] : ["ACCOUNT", "USER"]).map((value) => ({
    value,
    label: CONFIGURATION_TYPE_LABELS[value] ?? value,
  }))

  const showAllToggle = isRootAdmin
  const showTargets = showAll
  // A DEFAULT row is the application's own configuration and belongs to neither, so both go; the
  // other two scopes each keep only their own.
  const showAccount = showTargets && (!values.scope || values.scope === "ACCOUNT")
  const showUser = showTargets && (!values.scope || values.scope === "USER")

  const hasAnyFilter = Boolean(
    values.searchTerm ||
      values.versionMin ||
      values.versionMax ||
      values.scope ||
      accountUid ||
      userUid ||
      (!isScoped && values.strategy),
  )

  const handleClearAll = () =>
    onChange({
      searchTerm: undefined,
      scope: undefined,
      versionMin: undefined,
      versionMax: undefined,
      strategy: undefined,
      accountUid: undefined,
      userUid: undefined,
      targetAccountUid: undefined,
      targetUserUid: undefined,
    })

  return (
    <ConfigProvider theme={filledTheme}>
      <Row justify="start" align="middle" gutter={[16, 8]} wrap className="configurations-toolbar">
        <Col className="page-search-container">
          <Input.Search
            variant={values.searchTerm ? "filled" : "outlined"}
            allowClear
            placeholder={SEARCH_PLACEHOLDER[tab]}
            aria-label={SEARCH_PLACEHOLDER[tab]}
            value={draftSearch}
            onChange={(event) => {
              const next = event.target.value
              setDraftSearch(next)
              // antd's clear button reports a change, never a search, so emptying the box would
              // otherwise leave the term filtering behind it
              if (!next && values.searchTerm) onChange({ searchTerm: undefined })
            }}
            onSearch={(value) => onChange({ searchTerm: value.trim() || undefined })}
          />
        </Col>
        <Col>
          <VersionFilter
            versionMin={values.versionMin}
            versionMax={values.versionMax}
            onApply={(min, max) => onChange({ versionMin: min, versionMax: max })}
            onClear={() => onChange({ versionMin: undefined, versionMax: undefined })}
          />
        </Col>
        {isScoped && (
          <Col>
            <Select
              variant={values.scope ? "filled" : "outlined"}
              placeholder="Scope"
              aria-label="Filter by scope"
              allowClear
              value={values.scope}
              onChange={(value?: string) =>
                onChange({
                  scope: value || undefined,
                  // a target the new scope cannot carry would keep filtering out of sight
                  ...(value === "DEFAULT" || value === "USER" ? { accountUid: undefined } : {}),
                  ...(value === "DEFAULT" || value === "ACCOUNT" ? { userUid: undefined } : {}),
                })
              }
              style={{ minWidth: 140 }}
              options={scopeOptions}
            />
          </Col>
        )}
        {!isScoped && (
          <Col>
            <Select
              variant={values.strategy ? "filled" : "outlined"}
              placeholder="Format"
              aria-label="Filter by format"
              allowClear
              value={values.strategy}
              onChange={(value?: string) => onChange({ strategy: value || undefined })}
              style={{ minWidth: 180 }}
              options={STRATEGY_OPTIONS}
            />
          </Col>
        )}
        {showAccount && (
          <Col>
            <AccountUidSelector
              filled={Boolean(accountUid)}
              value={accountUid}
              onSelect={(uid) => onChange({ [accountKey]: uid })}
              onClear={() => onChange({ [accountKey]: undefined })}
            />
          </Col>
        )}
        {showUser && (
          <Col>
            <UserUidSelector
              filled={Boolean(userUid)}
              value={userUid}
              onSelect={(uid) => onChange({ [userKey]: uid })}
              onClear={() => onChange({ [userKey]: undefined })}
            />
          </Col>
        )}
        {showAllToggle && (
          <Col>
            <Checkbox
              checked={showAll}
              onChange={() =>
                onChange({
                  showAll: showAll ? undefined : true,
                  accountUid: undefined,
                  userUid: undefined,
                  targetAccountUid: undefined,
                  targetUserUid: undefined,
                })
              }
            >
              Show all
            </Checkbox>
          </Col>
        )}
        {hasAnyFilter && (
          <Col>
            <Button type="link" onClick={handleClearAll}>
              Clear all
            </Button>
          </Col>
        )}
      </Row>
    </ConfigProvider>
  )
}

export default ConfigurationFilters
