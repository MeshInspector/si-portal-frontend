import { ColorPicker, Form, Input, Typography } from "antd"
import type { Color } from "antd/es/color-picker"

import { HEX_PATTERN, PRESET_COLORS } from "../../utils/customization.util.ts"

const { Text } = Typography

interface ColorPickerButtonProps {
  label: string
  value?: string
  onChange?: (value: string) => void
}

const ColorPickerButton = ({ label, value, onChange }: ColorPickerButtonProps) => (
  <ColorPicker value={value} disabledAlpha onChange={(color: Color) => onChange?.(color.toHexString())}>
    <button
      type="button"
      className="preset-color-swatch"
      style={{ background: HEX_PATTERN.test(value ?? "") ? value : "transparent" }}
      aria-label={`Pick ${label.toLowerCase()} color`}
    />
  </ColorPicker>
)

const ColorFields = () => (
  <div className="preset-colors-card">
    {PRESET_COLORS.map(({ key, palette, hint }) => (
      <div className="preset-color-row" key={key}>
        <div className="preset-color-text">
          <span className="preset-color-title">{palette}</span>
          <Text type="secondary" className="preset-color-desc">
            {hint}
          </Text>
        </div>
        <Form.Item
          name={["colors", key]}
          className="preset-color-field"
          rules={[
            { required: true, message: `${palette} is required` },
            { pattern: HEX_PATTERN, message: "Use a hex colour such as #7C3AED" },
          ]}
        >
          <Input className="preset-color-input" placeholder="#000000" />
        </Form.Item>
        <Form.Item name={["colors", key]} noStyle>
          <ColorPickerButton label={palette} />
        </Form.Item>
      </div>
    ))}
  </div>
)

export default ColorFields
