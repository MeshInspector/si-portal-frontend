import { CheckOutlined, CloseOutlined, EditOutlined } from "@ant-design/icons"
import { Button, Input, Tooltip } from "antd"
import type React from "react"
import { useState } from "react"

import "./styles.css"

interface EditableFieldInput {
  value: string
  placeholder?: string
  required?: boolean
  ariaLabel?: string
}

interface EditableFieldProps {
  display: React.ReactNode
  inputs: EditableFieldInput[]
  onSave: (values: string[]) => Promise<unknown>
  isSaving: boolean
  canEdit: boolean
  editDisabled?: boolean
  disabledTooltip?: string
  multiline?: boolean
}

const EditableField: React.FC<EditableFieldProps> = ({
  display,
  inputs,
  onSave,
  isSaving,
  canEdit,
  editDisabled = false,
  disabledTooltip,
  multiline = false,
}) => {
  const [isEditing, setIsEditing] = useState(false)
  const [values, setValues] = useState<string[]>([])

  const startEdit = () => {
    setValues(inputs.map((input) => input.value))
    setIsEditing(true)
  }

  const cancelEdit = () => setIsEditing(false)

  const trimmed = values.map((value) => value.trim())
  const hasEmptyRequired = inputs.some((input, index) => input.required && !trimmed[index])
  const isUnchanged = inputs.every((input, index) => input.value === trimmed[index])

  const submit = async () => {
    if (hasEmptyRequired) return
    if (isUnchanged) {
      setIsEditing(false)
      return
    }
    try {
      await onSave(trimmed)
      setIsEditing(false)
    } catch {
      // error is surfaced by the mutation; keep the field in edit mode
    }
  }

  if (!isEditing) {
    return (
      <span className="editable-field-read">
        {display}
        {canEdit && (
          <Tooltip title={editDisabled ? disabledTooltip : "Edit"}>
            <Button
              type="text"
              size="small"
              icon={<EditOutlined />}
              onClick={startEdit}
              disabled={editDisabled}
              aria-label="Edit"
            />
          </Tooltip>
        )}
      </span>
    )
  }

  return (
    <span className="editable-field-edit">
      {inputs.map((input, index) => {
        const shared = {
          value: values[index],
          onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
            setValues((prev) => prev.map((value, i) => (i === index ? event.target.value : value))),
          onKeyDown: (event: React.KeyboardEvent) => {
            if (event.key === "Escape") cancelEdit()
          },
          placeholder: input.placeholder,
          "aria-label": input.ariaLabel,
          disabled: isSaving,
          autoFocus: index === 0,
        }
        return multiline ? (
          <Input.TextArea key={input.ariaLabel ?? index} {...shared} autoSize={{ minRows: 1, maxRows: 4 }} />
        ) : (
          <Input key={input.ariaLabel ?? index} {...shared} onPressEnter={submit} />
        )
      })}
      <Tooltip title="Save">
        <Button
          type="primary"
          size="small"
          icon={<CheckOutlined />}
          onClick={submit}
          loading={isSaving}
          disabled={hasEmptyRequired}
          aria-label="Save"
        />
      </Tooltip>
      <Tooltip title="Cancel">
        <Button size="small" icon={<CloseOutlined />} onClick={cancelEdit} disabled={isSaving} aria-label="Cancel" />
      </Tooltip>
    </span>
  )
}

export default EditableField
