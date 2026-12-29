import type { CreatorProfile, MapMarker, ProfilePost, Reel } from "./types"

export const SEARCH_TABS = [
  { id: "top", label: "Top" },
  { id: "people", label: "Users & Crews" },
  { id: "tags", label: "#Tags" },
  { id: "reels", label: "Reels" },
  { id: "posts", label: "Posts" },
  { id: "places", label: "Places" },
] as const

export type SearchTab = (typeof SEARCH_TABS)[number]["id"]

export interface SearchPost {
  key: string
  post: ProfilePost
  profile: CreatorProfile
}

export interface SearchDataset {
  profiles: CreatorProfile[]
  reels: Reel[]
  posts: SearchPost[]
  places: MapMarker[]
}

export interface TagDirectoryEntry {
  tag: string
  count: number
}

export interface SearchResults {
  profiles: CreatorProfile[]
  reels: Reel[]
  posts: SearchPost[]
  places: MapMarker[]
  tags: TagDirectoryEntry[]
}

const PROFILE_TAGS: Record<string, string[]> = {
  me: ["breaking", "jams", "kwb", "waterloo"],
  kwb: ["breaking", "cypher", "kwb", "waterloo", "workshops"],
  aria: ["bgirl", "breaking", "powermoves", "windmills"],
  urban: ["cypher", "toronto", "streetculture", "breaking"],
  flex: ["bboy", "breaking", "powermoves", "workshops", "kitchener"],
  shadow: ["djset", "scratch", "music", "waterloo"],
  vans: ["streetculture", "style", "sneakers"],
  to: ["cypher", "toronto", "breaking"],
}

const REEL_TAGS: Record<string, string[]> = {
  r1: ["breaking", "cypher", "live", "waterloo", "kwb"],
  r2: ["breaking", "bgirl", "powermoves", "windmills", "live"],
  r3: ["breaking", "bboy", "powermoves", "tutorial", "kitchener"],
  r4: ["djset", "music", "scratch", "waterloo"],
}

export const TRENDING_TAGS = ["breaking", "cypher", "powermoves", "bgirl", "djset", "waterloo", "kitchener", "toronto"]

export function normalizeSearch(value: string) {
  return value.trim().toLowerCase().replace(/^[@#]+/, "").replace(/\s+/g, " ")
}

function compact(value: string) {
  return normalizeSearch(value).replace(/[^a-z0-9_]/g, "")
}

function includesQuery(haystack: string, query: string) {
  const normalizedHaystack = normalizeSearch(haystack)
  const compactHaystack = compact(haystack)
  return normalizeSearch(query)
    .split(" ")
    .filter(Boolean)
    .every((token) => normalizedHaystack.includes(token) || compactHaystack.includes(compact(token)))
}

export function profileHashtags(profile: CreatorProfile) {
  return PROFILE_TAGS[profile.creator.id] ?? compact(profile.creator.handle).split("_").filter(Boolean)
}

export function reelHashtags(reel: Reel) {
  return REEL_TAGS[reel.id] ?? [compact(reel.tag), compact(reel.creator.handle)].filter(Boolean)
}

export function postHashtags(item: SearchPost) {
  const captionTags = Array.from(item.post.caption?.matchAll(/#([a-z0-9_]+)/gi) ?? [], (match) => match[1]?.toLowerCase() ?? "")
  return Array.from(new Set([
    ...profileHashtags(item.profile),
    ...captionTags,
    ...(item.post.isReel ? ["reels"] : []),
    ...(item.post.isLive ? ["live"] : []),
  ]))
}

function profileText(profile: CreatorProfile) {
  return [
    profile.creator.displayName,
    profile.creator.handle,
    profile.crew ?? "",
    profile.location ?? "",
    profile.bio,
    profileHashtags(profile).join(" "),
  ].join(" ")
}

function reelText(reel: Reel) {
  return [reel.title, reel.subtitle, reel.tag, reel.creator.displayName, reel.creator.handle, reelHashtags(reel).join(" ")].join(" ")
}

function postText(item: SearchPost) {
  return [item.post.caption ?? "", profileText(item.profile), postHashtags(item).join(" ")].join(" ")
}

function placeText(place: MapMarker) {
  return [place.title, place.description, place.label, place.host ?? "", place.time ?? ""].join(" ")
}

export function tagDirectory(data: SearchDataset): TagDirectoryEntry[] {
  const media = new Map<string, Set<string>>()
  const add = (tag: string, key: string) => {
    if (!tag) return
    const entries = media.get(tag) ?? new Set<string>()
    entries.add(key)
    media.set(tag, entries)
  }
  data.reels.forEach((reel) => reelHashtags(reel).forEach((tag) => add(tag, `reel-${reel.id}`)))
  data.posts.forEach((item) => postHashtags(item).forEach((tag) => add(tag, item.key)))
  return Array.from(media, ([tag, entries]) => ({ tag, count: entries.size }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
}

const EMPTY_RESULTS: SearchResults = { profiles: [], reels: [], posts: [], places: [], tags: [] }

export function searchJams(data: SearchDataset, query: string): SearchResults {
  const normalized = normalizeSearch(query)
  if (!normalized) return EMPTY_RESULTS

  const peopleOnly = query.trim().startsWith("@")
  const tagOnly = query.trim().startsWith("#")
  const tags = tagDirectory(data).filter((entry) => includesQuery(entry.tag, normalized))
  const profiles = data.profiles.filter((profile) => includesQuery(profileText(profile), normalized))
  if (peopleOnly) return { ...EMPTY_RESULTS, profiles }

  const reels = data.reels.filter((reel) => includesQuery(reelText(reel), normalized))
  const posts = data.posts.filter((item) => includesQuery(postText(item), normalized))
  const places = data.places.filter((place) => includesQuery(placeText(place), normalized))

  if (tagOnly) {
    const taggedProfiles = profiles.filter((profile) => profileHashtags(profile).some((tag) => includesQuery(tag, normalized)))
    const taggedReels = reels.filter((reel) => reelHashtags(reel).some((tag) => includesQuery(tag, normalized)))
    const taggedPosts = posts.filter((item) => postHashtags(item).some((tag) => includesQuery(tag, normalized)))
    return { profiles: taggedProfiles, reels: taggedReels, posts: taggedPosts, places: [], tags }
  }

  return { profiles, reels, posts, places, tags }
}

export function updateRecentSearches(current: string[], query: string) {
  const value = query.trim().slice(0, 80)
  if (!value) return current
  return [value, ...current.filter((item) => item.toLowerCase() !== value.toLowerCase())].slice(0, 6)
}

export function validateRecentSearches(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null
  return value.filter((item): item is string => typeof item === "string").map((item) => item.trim().slice(0, 80)).filter(Boolean).slice(0, 6)
}
