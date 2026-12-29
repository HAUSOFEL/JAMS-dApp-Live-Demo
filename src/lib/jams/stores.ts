import { useSyncExternalStore } from "react"
import type { DistanceUnit } from "./location"
import { updateRecentSearches, validateRecentSearches } from "./search"

function createStore<T>(initial: T, storageKey?: string, validate?: (v: unknown) => T | null) {
  let value = initial
  let loaded = false
  const listeners = new Set<() => void>()
  const load = () => {
    if (loaded || !storageKey || typeof window === "undefined") return
    loaded = true
    try {
      const raw = window.localStorage.getItem(storageKey)
      const v = raw ? validate?.(JSON.parse(raw)) : null
      if (v !== null && v !== undefined) value = v
    } catch { /* ignore bad storage */ }
  }
  return {
    get: () => { load(); return value },
    set: (next: T) => {
      value = next
      if (storageKey) try { window.localStorage.setItem(storageKey, JSON.stringify(next)) } catch { /* full */ }
      listeners.forEach((l) => l())
    },
    subscribe: (l: () => void) => { listeners.add(l); return () => listeners.delete(l) },
    initial,
  }
}

/** Reels sound: shared so unmuting one reel keeps sound on while swiping (Instagram behaviour). */
const soundStore = createStore(true, "jams.reelsMuted", (value) => typeof value === "boolean" ? value : null)
export function useReelsMuted() {
  const muted = useSyncExternalStore(soundStore.subscribe, soundStore.get, () => true)
  return [muted, (m: boolean) => soundStore.set(m)] as const
}

export interface NotificationPreferences {
  live: boolean
  battles: boolean
  events: boolean
  mentions: boolean
}

export interface AppSettings {
  distanceUnit: DistanceUnit
  notifications: NotificationPreferences
  showCryptoDetails: boolean
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  distanceUnit: "km",
  notifications: { live: true, battles: true, events: true, mentions: true },
  showCryptoDetails: false,
}

export function validateAppSettings(value: unknown): AppSettings | null {
  if (!value || typeof value !== "object") return null
  const saved = value as Partial<AppSettings>
  const notices = saved.notifications && typeof saved.notifications === "object"
    ? saved.notifications
    : DEFAULT_APP_SETTINGS.notifications
  return {
    distanceUnit: saved.distanceUnit === "mi" ? "mi" : "km",
    notifications: {
      live: typeof notices.live === "boolean" ? notices.live : true,
      battles: typeof notices.battles === "boolean" ? notices.battles : true,
      events: typeof notices.events === "boolean" ? notices.events : true,
      mentions: typeof notices.mentions === "boolean" ? notices.mentions : true,
    },
    showCryptoDetails: saved.showCryptoDetails === true,
  }
}

const settingsStore = createStore<AppSettings>(DEFAULT_APP_SETTINGS, "jams.appSettings", validateAppSettings)
export function useAppSettings() {
  const settings = useSyncExternalStore(settingsStore.subscribe, settingsStore.get, () => DEFAULT_APP_SETTINGS)
  const update = (patch: Partial<AppSettings>) => settingsStore.set({ ...settingsStore.get(), ...patch })
  return [settings, update] as const
}

/** Sample-data reset deliberately excludes jams.embeddedWallet. */
export const SAMPLE_RESET_KEYS = [
  "jams.activeCrewRole",
  "jams.appSettings",
  "jams.chatMessages",
  "jams.claimedPasses",
  "jams.customChatRooms",
  "jams.dancerProfile",
  "jams.myHighlights",
  "jams.profileEdits",
  "jams.reelsMuted",
  "jams.recentSearches",
  "jams.userLocation",
] as const

export function resetSampleData() {
  if (typeof window === "undefined") return false
  try {
    SAMPLE_RESET_KEYS.forEach((key) => window.localStorage.removeItem(key))
    return true
  } catch {
    return false
  }
}

export interface ProfileEdits {
  displayName: string
  handle: string
  avatarUrl: string
  bio: string
  crew: string
  location: string
  styles: string[]
  links: { label: string; url: string }[]
  privateFollowLists?: boolean
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "")
export function validateProfileEdits(v: unknown): ProfileEdits | null {
  if (!v || typeof v !== "object") return null
  const o = v as Partial<Record<keyof ProfileEdits, unknown>>
  const avatar = str(o.avatarUrl, 500)
  return {
    displayName: str(o.displayName, 40),
    handle: str(o.handle, 30).replace(/[^a-zA-Z0-9_.]/g, ""),
    avatarUrl: /^(https:\/\/|data:image\/|\/assets\/)/.test(avatar) ? avatar : "",
    bio: str(o.bio, 150),
    crew: str(o.crew, 40),
    location: str(o.location, 60),
    privateFollowLists: o.privateFollowLists === true,
    styles: Array.isArray(o.styles) ? o.styles.filter((s): s is string => typeof s === "string").slice(0, 8) : [],
    links: Array.isArray(o.links)
      ? o.links
          .filter((l): l is { label: string; url: string } => !!l && typeof l === "object")
          .map((l) => ({ label: str(l.label, 30), url: str(l.url, 200) }))
          .filter((l) => /^https?:\/\//.test(l.url))
          .slice(0, 5)
      : [],
  }
}

const profileStore = createStore<ProfileEdits | null>(null, "jams.profileEdits", validateProfileEdits)
export function useProfileEdits() {
  const edits = useSyncExternalStore(profileStore.subscribe, profileStore.get, () => null)
  return [edits, (e: ProfileEdits) => profileStore.set(e)] as const
}

/** Own highlight saves (device-only sample): highlight index -> saved story slides. */
export interface SavedStory { id: string; imageUrl: string; caption: string; savedAt: number }
type SavedHighlights = Record<string, SavedStory[]>
const highlightStore = createStore<SavedHighlights>({}, "jams.myHighlights", (v) =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as SavedHighlights) : null)
export function useSavedHighlights() {
  const saved = useSyncExternalStore(highlightStore.subscribe, highlightStore.get, () => highlightStore.initial)
  const toggle = (index: number, story: Omit<SavedStory, "savedAt">) => {
    const cur = highlightStore.get()
    const list = cur[index] ?? []
    const exists = list.some((s) => s.id === story.id)
    highlightStore.set({ ...cur, [index]: exists ? list.filter((s) => s.id !== story.id) : [{ ...story, savedAt: Date.now() }, ...list] })
    return !exists
  }
  return [saved, toggle] as const
}

/** Recent discovery queries stay on this device and are cleared by sample reset. */
const recentSearchStore = createStore<string[]>([], "jams.recentSearches", validateRecentSearches)
export function useRecentSearches() {
  const recent = useSyncExternalStore(recentSearchStore.subscribe, recentSearchStore.get, () => recentSearchStore.initial)
  const remember = (query: string) => recentSearchStore.set(updateRecentSearches(recentSearchStore.get(), query))
  const clear = () => recentSearchStore.set([])
  return { recent, remember, clear }
}
