import type React from "react"

import Copyable from "../Copyable"
import EditableField from "../EditableField"

interface CaseDoctorFieldProps {
  value: string
  doctorFirstName: string
  doctorLastName: string
  onSave: (values: string[]) => Promise<unknown>
  isSaving: boolean
  canEdit: boolean
  editDisabled?: boolean
  disabledTooltip?: string
}

const CaseDoctorField: React.FC<CaseDoctorFieldProps> = ({
  value,
  doctorFirstName,
  doctorLastName,
  onSave,
  isSaving,
  canEdit,
  editDisabled = false,
  disabledTooltip,
}) => (
  <EditableField
    display={<Copyable value={value}>{value || "-"}</Copyable>}
    inputs={[
      { value: doctorFirstName, placeholder: "First name", ariaLabel: "Doctor first name" },
      { value: doctorLastName, placeholder: "Last name", ariaLabel: "Doctor last name" },
    ]}
    onSave={onSave}
    isSaving={isSaving}
    canEdit={canEdit}
    editDisabled={editDisabled}
    disabledTooltip={disabledTooltip}
  />
)

export default CaseDoctorField
