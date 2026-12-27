import { useSyncExternalStore } from "react"

import { mockChannels } from "./mock-data"
import type { ChatChannel, ChatMessage, RoomAccess } from "./types"
import type { CrewRoleId } from "./crew-roles"

const ROOMS_KEY = "jams.customChatRooms"
const MESSAGES_KEY = "jams.chatMessages"
const EMPTY_ROOMS: ChatChannel[] = []

export const backstageChannel: ChatChannel = {
  id: "crew-backstage",
  name: "crew-backstage",
  description: "Sample staff coordination, stage cues and artist updates",
  membersOnline: 8,
  icon: "🔒",
  access: "staff",
}

export const DEFAULT_MESSAGES: ChatMessage[] = [
  { id: "pinned", author: "JAMS Crew", text: "Welcome! Keep it respectful — peace, love, unity & having fun. ✌️", time: "Pinned", pinned: true },
  { id: "sample-1", author: "b-girl_nova", text: "Anyone pulling up to the cypher tonight?", time: "6:42 PM" },
  { id: "sample-2", author: "lil_footwork", text: "Pulling up! DJ is playing funk breaks all night 🔥", time: "6:45 PM" },
  { id: "sample-3", author: "crew_kw", text: "Practice session after, bring knee pads", time: "6:51 PM" },
]

function createPersistentStore<T>(key: string, initial: T, validate: (value: unknown) => T | null) {
  let value = initial
  let loaded = false
  const listeners = new Set<() => void>()
  const load = () => {
    if (loaded || typeof window === "undefined") return
    loaded = true
    try {
      const raw = window.localStorage.getItem(key)
      const saved = raw ? validate(JSON.parse(raw)) : null
      if (saved) value = saved
    } catch { /* Ignore unavailable or malformed device storage. */ }
  }
  return {
    get: () => { load(); return value },
    set: (next: T) => {
      value = next
      if (typeof window !== "undefined") {
        try { window.localStorage.setItem(key, JSON.stringify(next)) } catch { /* Keep session state. */ }
      }
      listeners.forEach((listener) => listener())
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

function isAccess(value: unknown): value is RoomAccess {
  return value === "open" || value === "organizers" || value === "staff"
}

export function validateChatRooms(value: unknown): ChatChannel[] | null {
  if (!Array.isArray(value)) return null
  return value.flatMap((item): ChatChannel[] => {
    if (!item || typeof item !== "object") return []
    const room = item as Partial<ChatChannel>
    if (typeof room.id !== "string" || !room.id.startsWith("room-") || typeof room.name !== "string" || !room.name.trim()) return []
    return [{
      id: room.id.slice(0, 80),
      name: room.name.trim().slice(0, 40),
      description: typeof room.description === "string" ? room.description.slice(0, 120) : "",
      icon: typeof room.icon === "string" ? room.icon.slice(0, 4) : "#",
      access: isAccess(room.access) ? room.access : "open",
      dialect: room.dialect === true,
      custom: true,
      membersOnline: 1,
    }]
  }).slice(0, 50)
}

function validateMessages(value: unknown): Record<string, ChatMessage[]> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  const result: Record<string, ChatMessage[]> = {}
  for (const [roomId, list] of Object.entries(value)) {
    if (!Array.isArray(list)) continue
    result[roomId] = list.flatMap((item): ChatMessage[] => {
      if (!item || typeof item !== "object") return []
      const message = item as Partial<ChatMessage>
      if (typeof message.id !== "string" || typeof message.author !== "string" || typeof message.text !== "string") return []
      return [{
        id: message.id.slice(0, 80),
        author: message.author.slice(0, 40),
        text: message.text.slice(0, 500),
        time: typeof message.time === "string" ? message.time.slice(0, 30) : "",
        mine: message.mine === true,
        pinned: message.pinned === true,
      }]
    }).slice(-100)
  }
  return result
}

const roomStore = createPersistentStore<ChatChannel[]>(ROOMS_KEY, [], validateChatRooms)
const messageStore = createPersistentStore<Record<string, ChatMessage[]>>(MESSAGES_KEY, {}, validateMessages)

export function canAccessRoom(channel: ChatChannel, role: CrewRoleId): boolean {
  if (!channel.access || channel.access === "open") return true
  if (channel.access === "organizers") return role === "organizer"
  return role !== "dancer"
}

export function roomAccessLabel(channel: ChatChannel): string {
  if (channel.access === "organizers") return "Organizers only"
  if (channel.access === "staff") return "Staff & artists"
  return "Open community"
}

export function useChatRooms() {
  const custom = useSyncExternalStore(roomStore.subscribe, roomStore.get, () => EMPTY_ROOMS)
  return [...mockChannels, backstageChannel, ...custom]
}

export interface NewChatRoom {
  name: string
  description: string
  icon: string
  access: RoomAccess
  dialect: boolean
}

export function createChatRoom(input: NewChatRoom): ChatChannel {
  const room: ChatChannel = {
    id: `room-${crypto.randomUUID()}`,
    name: input.name.trim().replace(/^#+/, "").slice(0, 40),
    description: input.description.trim().slice(0, 120),
    icon: input.icon,
    access: input.access,
    dialect: input.dialect,
    custom: true,
    membersOnline: 1,
  }
  roomStore.set([...roomStore.get(), room])
  const welcome: ChatMessage = {
    id: `welcome-${room.id}`,
    author: "JAMS Crew",
    text: `Welcome to ${room.name}. You created this device-only sample room.`,
    time: "Now",
    pinned: true,
  }
  messageStore.set({ ...messageStore.get(), [room.id]: [welcome] })
  return room
}

export function useRoomMessages(roomId: string) {
  const messages = useSyncExternalStore(
    messageStore.subscribe,
    () => messageStore.get()[roomId] ?? DEFAULT_MESSAGES,
    () => DEFAULT_MESSAGES,
  )
  const send = (text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return
    const current = messageStore.get()[roomId] ?? DEFAULT_MESSAGES
    const message: ChatMessage = {
      id: crypto.randomUUID(),
      author: "You",
      text: trimmed.slice(0, 500),
      time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
      mine: true,
    }
    messageStore.set({ ...messageStore.get(), [roomId]: [...current, message].slice(-100) })
  }
  return { messages, send }
}
