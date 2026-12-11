import Cookies from "js-cookie"

const SESSION_COOKIE_NAME = "session_start_at"
const LAST_SEEN_STORAGE_KEY = "session_last_seen_at"
const CLOCK_SLACK_MS = 60_000

export const SESSION_MAX_MS = 24 * 60 * 60 * 1000
export const SESSION_WARN_BEFORE_MS = 15 * 60 * 1000

export type SessionStatus = "active" | "expiring-soon" | "expired"

const cookieDomain = import.meta.env.VITE_UPPER_DOMAIN_NAME as string | undefined

const cookieOptions = {
  domain: cookieDomain ? `.${cookieDomain}` : undefined,
  path: "/",
  secure: window?.location.protocol === "https:",
  sameSite: "lax" as const,
  expires: 1,
}

export const getSessionStartAt = (): Date | null => {
  const raw = Cookies.get(SESSION_COOKIE_NAME)
  if (!raw) return null
  const date = new Date(raw)
  return Number.isNaN(date.getTime()) ? null : date
}

export const markSessionStart = (startAt: Date = new Date()): void => {
  Cookies.set(SESSION_COOKIE_NAME, startAt.toISOString(), cookieOptions)
}

export const clearSessionStart = (): void => {
  Cookies.remove(SESSION_COOKIE_NAME, { domain: cookieOptions.domain, path: cookieOptions.path })
  try {
    localStorage.removeItem(LAST_SEEN_STORAGE_KEY)
  } catch {
    // localStorage may be disabled (private mode, quota); ignore
  }
}

const getLastSeenAt = (): number => {
  try {
    const raw = localStorage.getItem(LAST_SEEN_STORAGE_KEY)
    if (!raw) return 0
    const parsed = Number.parseInt(raw, 10)
    return Number.isFinite(parsed) ? parsed : 0
  } catch {
    return 0
  }
}

export const updateLastSeen = (now: number = Date.now()): void => {
  try {
    if (now > getLastSeenAt()) localStorage.setItem(LAST_SEEN_STORAGE_KEY, String(now))
  } catch {
    // ignore
  }
}

export const getSessionStatus = (now: number = Date.now()): SessionStatus => {
  const start = getSessionStartAt()
  if (!start) return "active"
  if (start.getTime() > now + CLOCK_SLACK_MS) return "expired"
  const lastSeen = getLastSeenAt()
  if (lastSeen && now + CLOCK_SLACK_MS < lastSeen) return "expired"

  const elapsed = now - start.getTime()
  if (elapsed >= SESSION_MAX_MS) return "expired"
  if (elapsed >= SESSION_MAX_MS - SESSION_WARN_BEFORE_MS) return "expiring-soon"
  return "active"
}

export const getMsUntilExpiry = (now: number = Date.now()): number => {
  const start = getSessionStartAt()
  if (!start) return SESSION_MAX_MS
  return Math.max(0, SESSION_MAX_MS - (now - start.getTime()))
}
