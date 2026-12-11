import cn from "classnames"
import type { ECaseType } from "../../types/case.ts"
import { CASE_TYPE_OPTIONS } from "./case-type-options.tsx"
import "./styles.css"

interface CaseTypeSelectorProps {
  value?: ECaseType
  onChange?: (value: ECaseType) => void
  disabled?: boolean
  name?: string
}

const CaseTypeSelector = ({ value, onChange, disabled, name = "caseType" }: CaseTypeSelectorProps) => {
  return (
    <div className="case-type-selector">
      {CASE_TYPE_OPTIONS.map((option) => {
        const isDisabled = disabled || option.disabled
        const isSelected = value === option.value
        return (
          <label
            key={option.value}
            className={cn("case-type-selector__option", {
              "case-type-selector__option--selected": isSelected,
              "case-type-selector__option--disabled": isDisabled,
            })}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={isSelected}
              disabled={isDisabled}
              onChange={() => onChange?.(option.value)}
              className="case-type-selector__input"
            />
            <span className="case-type-selector__icon">{option.icon}</span>
            <span className="case-type-selector__label">{option.label}</span>
            {option.disabled && <span className="case-type-selector__badge">Soon</span>}
          </label>
        )
      })}
    </div>
  )
}

export default CaseTypeSelector
