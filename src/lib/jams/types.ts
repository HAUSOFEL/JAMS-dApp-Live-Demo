// Domain types for the JAMS engine.
// These are intentionally shaped to map 1:1 onto Supabase tables so the mock
// data layer in `data.ts` can be swapped for real-time queries with no changes
// to the UI components that consume them.

export type TabId = "home" | "reels" | "profile" | "chat" | "map" | "blinks"

export type ModalId = "menu" | "creator" | "tip" | "propose" | null

/** Maps to a `profiles` / `creators` row. */
export interface Creator {
  id: string
  handle: string
  displayName: string
  /** Single-letter / short avatar fallback used by the story + reel rings. */
  initials: string
  accentColor?: string
  /** Optional profile picture for the creator. */
  avatarUrl?: string
}

/** Maps to a `stories` view joined with live `streams`. Drives the IG-style rail. */
export interface Story {
  id: string
  creator: Creator
  isLive: boolean
  /** Optional link into a specific reel/stream when tapped. */
  streamId?: string
}

/** Maps to a `streams` row. Drives the endless Reels feed. */
export interface Reel {
  id: string
  creator: Creator
  title: string
  subtitle: string
  /** e.g. "Live Session", "Community Clip", "Scratch Session". */
  tag: string
  isLive: boolean
  viewers?: number
  likes: number
  /** Gradient used as the video poster placeholder until a real HLS/WebRTC feed is wired. */
  gradient: string
  /** Looping video source for the reel. */
  videoUrl?: string
  /** Poster image shown before the video loads. */
  posterUrl?: string
}

/** Maps to an `events` row. */
export interface JamEvent {
  id: string
  title: string
  location: string
  description: string
  month: string
  day: string
  time: string
  isFeatured?: boolean
  /** Stable link to this event's map/detail record. */
  mapMarkerId?: string
}

/** Maps to an `event_locations` row for the unified interactive map. */
export interface MapMarker {
  id: string
  title: string
  description: string
  label: string
  /** Percentage coordinates within the map canvas (0-100). */
  x: number
  y: number
  variant: "live" | "hub"
  linkedStreamId?: string
  /** Human-readable schedule badge, e.g. "Today · 6:00 PM". */
  time?: string
  /** Drives the CTA: general jams claim a pass, workshops sign up. */
  kind?: "event" | "workshop"
  /** Crew / organisation hosting the event. */
  host?: string
  /** e.g. "Free Entry", "Solana Pass". */
  passType?: string
}

export type RoomAccess = "open" | "organizers" | "staff"

/** Maps to a `chat_channels` row. */
export interface ChatChannel {
  id: string
  name: string
  description: string
  membersOnline?: number
  highlighted?: boolean
  icon?: string
  /** Device-demo access level; real authorization requires a backend. */
  access?: RoomAccess
  dialect?: boolean
  custom?: boolean
}

export interface ChatMessage {
  id: string
  author: string
  text: string
  time: string
  mine?: boolean
  pinned?: boolean
}

/** Maps to a `crew_portals` row — embedded dApp browser / Blink endpoints. */
export interface CrewPortal {
  id: string
  name: string
  url: string
  description: string
}

/** A single tile in the Instagram-style creator profile grid. Maps to a `posts` row. */
export interface ProfilePost {
  id: string
  gradient: string
  /** Thumbnail photo for the grid tile. */
  imageUrl?: string
  likes: number
  isLive?: boolean
  isReel?: boolean
  /** Video source for uploaded reels. */
  videoUrl?: string
  caption?: string
  /** Optional link into the Reels feed when tapped. */
  streamId?: string
}

/** Maps to a `profiles` row joined with aggregate counts. Drives the Creator Profile view. */
export interface CreatorProfile {
  creator: Creator
  bio: string
  crew?: string
  location?: string
  stats: { posts: number; followers: number; following: number }
  posts: ProfilePost[]
}

/** Maps to a `sponsors` row for the marquee ticker. */
export interface Sponsor {
  id: string
  name: string
  featured?: boolean
}


/** Maps to a realtime `stream_comments` row. */
export interface Comment {
  id: string
  author: string
  text: string
  createdAt: number
}

export interface WalletSession {
  address: string
  chain: string
  balanceSol: number
}

/** Onboarding answers collected during the first-run welcome flow. */
export interface DancerProfile {
  displayName: string
  styles: string[]
  city: string
}

/** A ticket a dancer has claimed for an event or workshop. */
export interface ClaimedPass {
  id: string
  title: string
  host: string
  passType: string
  schedule: string
  venue: string
  payload: string
  calendarHref: string
  claimedAt: number
}

export type BracketRoundId = "quarterfinals" | "semifinals" | "finals"
export type BracketVote = "red" | "blue" | "tie"

export interface BracketCompetitor {
  id: string
  creatorId: string
  avatarUrl?: string | undefined
  handle: string
  displayName: string
  crewName?: string | undefined
  seed: number
}

export interface BracketMatch {
  id: string
  roundId: BracketRoundId
  matchNumber: number
  red?: BracketCompetitor | undefined
  blue?: BracketCompetitor | undefined
  sourceMatchIds?: [string, string]
  score: { red: number; blue: number }
  status: "live" | "on_deck" | "completed" | "upcoming"
  winnerId?: string | undefined
  scheduledTime: string
  extraRound?: boolean
}

export interface BattleBracket {
  id: string
  eventTitle: string
  category: string
  currentStage: BracketRoundId
  rounds: BracketRoundId[]
  matches: BracketMatch[]
  prizePool: number
  viewers: number
}
