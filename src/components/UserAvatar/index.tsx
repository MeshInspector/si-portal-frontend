import { Avatar } from "antd"

import "./styles.css"

interface UserAvatarProps {
  name: string
  size?: number
  color?: string
}

const getInitials = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return "?"
  if (words.length === 1) return words[0][0].toUpperCase()
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase()
}

const UserAvatar = ({ name, size = 40, color }: UserAvatarProps) => (
  <Avatar
    size={size}
    className="user-avatar"
    style={color ? { background: color, color: "#fff" } : undefined}
    aria-hidden="true"
  >
    {getInitials(name)}
  </Avatar>
)

export default UserAvatar
