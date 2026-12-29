import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { useMapMarkers, useReels } from "@/lib/jams/data"
import { mockProfiles } from "@/lib/jams/mock-data"
import { appUrl, shareLink, shareToastText } from "@/lib/jams/share"
import { useProfileEdits, useRecentSearches, useReelsMuted } from "@/lib/jams/stores"
import { useUploads } from "@/lib/jams/uploads"
import { SEARCH_TABS, TRENDING_TAGS, searchJams, tagDirectory, type SearchDataset, type SearchPost, type SearchTab, type TagDirectoryEntry } from "@/lib/jams/search"
import type { CreatorProfile, MapMarker, Reel } from "@/lib/jams/types"
import { useJams } from "../jams-context"
import { ChevronLeftIcon, CloseIcon, HeartIcon, PinIcon, ReelsIcon, SearchIcon, ShareIcon } from "../icons"
import { Volume2, VolumeX } from "lucide-react"

function formatCount(value: number) {
  if (value >= 1000) return `${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`
  return String(value)
}

export function SearchScreen() {
  const params = useSearch({ from: "/" })
  const navigate = useNavigate({ from: "/" })
  const reels = useReels()
  const places = useMapMarkers()
  const uploads = useUploads()
  const [edits] = useProfileEdits()
  const { recent, remember, clear } = useRecentSearches()
  const { openProfile, openStream, openEvent, closeProfile, followedCreatorIds, toggleFollow, showToast } = useJams()
  const [submitted, setSubmitted] = useState(Boolean(params.q))
  const [selectedPost, setSelectedPost] = useState<SearchPost | null>(null)

  const query = params.q ?? ""
  const activeTab: SearchTab = SEARCH_TABS.some((tab) => tab.id === params.searchTab) ? params.searchTab as SearchTab : "top"

  const data = useMemo<SearchDataset>(() => {
    const profiles = Object.values(mockProfiles).map((profile): CreatorProfile => {
      if (profile.creator.id !== "me" || !edits) return profile
      return {
        ...profile,
        bio: edits.bio,
        ...(edits.crew ? { crew: edits.crew } : {}),
        ...(edits.location ? { location: edits.location } : {}),
        creator: {
          ...profile.creator,
          displayName: edits.displayName,
          handle: edits.handle,
          initials: edits.displayName.slice(0, 2).toUpperCase(),
          ...(edits.avatarUrl ? { avatarUrl: edits.avatarUrl } : {}),
        },
      }
    })
    return {
      profiles,
      reels,
      places,
      posts: profiles.flatMap((profile) => {
        const posts = profile.creator.id === "me" ? [...uploads, ...profile.posts] : profile.posts
        return posts.map((post) => ({ key: `${profile.creator.id}-${post.id}`, post, profile }))
      }),
    }
  }, [edits, places, reels, uploads])

  const results = useMemo(() => searchJams(data, query), [data, query])
  const directory = useMemo(() => tagDirectory(data), [data])

  const updateUrl = useCallback((values: { q?: string | undefined; searchTab?: string | undefined; discover?: "1" | undefined }) => {
    void navigate({
      to: ".",
      replace: true,
      search: (previous) => {
        const next = { ...previous }
        if ("q" in values) {
          if (values.q === undefined) delete next.q
          else next.q = values.q
        }
        if ("searchTab" in values) {
          if (values.searchTab === undefined) delete next.searchTab
          else next.searchTab = values.searchTab
        }
        if ("discover" in values) {
          if (values.discover === undefined) delete next.discover
          else next.discover = values.discover
        }
        return next
      },
    })
  }, [navigate])

  const closeSearch = useCallback(() => {
    setSelectedPost(null)
    updateUrl({ discover: undefined, q: undefined, searchTab: undefined })
  }, [updateUrl])

  useEffect(() => {
    const dismiss = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      if (selectedPost) setSelectedPost(null)
      else closeSearch()
    }
    window.addEventListener("keydown", dismiss)
    return () => window.removeEventListener("keydown", dismiss)
  }, [closeSearch, selectedPost])

  function changeQuery(value: string) {
    setSubmitted(false)
    updateUrl({ q: value || undefined, searchTab: undefined })
  }

  function submitSearch(event?: FormEvent) {
    event?.preventDefault()
    const value = query.trim()
    if (!value) return
    remember(value)
    setSubmitted(true)
    updateUrl({ q: value, searchTab: activeTab === "top" ? undefined : activeTab })
  }

  function chooseTag(tag: string) {
    const value = `#${tag}`
    remember(value)
    setSubmitted(true)
    updateUrl({ q: value, searchTab: "top" })
  }

  function openCreator(creatorId: string) {
    remember(query)
    closeProfile()
    closeSearch()
    openProfile(creatorId)
  }

  function playReel(reel: Reel) {
    remember(query)
    closeSearch()
    openStream(reel.id)
  }

  function openPlace(place: MapMarker) {
    remember(query)
    closeSearch()
    openEvent(place)
  }

  const hasResults = results.profiles.length + results.reels.length + results.posts.length + results.places.length + results.tags.length > 0
  const mediaItems: Array<{ key: string; kind: "reel"; reel: Reel } | { key: string; kind: "post"; item: SearchPost }> = activeTab === "reels"
    ? results.reels.map((reel) => ({ key: `reel-${reel.id}`, kind: "reel", reel }))
    : activeTab === "posts"
      ? results.posts.map((item) => ({ key: item.key, kind: "post", item }))
      : [
          ...results.reels.map((reel): { key: string; kind: "reel"; reel: Reel } => ({ key: `reel-${reel.id}`, kind: "reel", reel })),
          ...results.posts.map((item): { key: string; kind: "post"; item: SearchPost } => ({ key: item.key, kind: "post", item })),
        ]

  return (
    <section role="dialog" aria-modal="true" aria-label="Search JAMS" className="animate-fade-in absolute inset-0 z-[70] flex flex-col bg-background">
      <header className="shrink-0 border-b border-border bg-surface px-3 pb-3 pt-4">
        <div className="flex items-center gap-2">
          <button type="button" onClick={closeSearch} aria-label="Close search" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground">
            <ChevronLeftIcon className="h-5 w-5" />
          </button>
          <form onSubmit={submitSearch} className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-primary/50 bg-secondary px-3 py-2 focus-within:border-primary">
            <SearchIcon className="h-4 w-4 shrink-0 text-primary" />
            <input
              autoFocus
              value={query}
              onChange={(event) => changeQuery(event.target.value)}
              aria-label="Search creators, tags, reels, posts, and places"
              placeholder="Search JAMS"
              autoComplete="off"
              maxLength={80}
              className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            {query ? (
              <button type="button" onClick={() => changeQuery("")} aria-label="Clear search" className="shrink-0 text-muted-foreground">
                <CloseIcon className="h-4 w-4" />
              </button>
            ) : null}
          </form>
        </div>
        {query && submitted ? (
          <div role="tablist" aria-label="Search categories" className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
            {SEARCH_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => updateUrl({ searchTab: tab.id === "top" ? undefined : tab.id })}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-bold ${activeTab === tab.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-secondary text-muted-foreground"}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        ) : null}
      </header>

      <div className="no-scrollbar flex-1 overflow-y-auto overscroll-contain px-4 pb-8 pt-4">
        {!query ? (
          <BrowseDirectory
            recent={recent}
            clearRecent={clear}
            chooseRecent={(value) => { remember(value); setSubmitted(true); updateUrl({ q: value, searchTab: "top" }) }}
            profiles={data.profiles.filter((profile) => profile.creator.id !== "me").slice(0, 4)}
            tags={TRENDING_TAGS.map((tag) => directory.find((entry) => entry.tag === tag)).filter((entry): entry is TagDirectoryEntry => Boolean(entry))}
            places={places}
            openCreator={openCreator}
            chooseTag={chooseTag}
            openPlace={openPlace}
          />
        ) : !submitted ? (
          <Suggestions query={query} results={results} submit={() => submitSearch()} openCreator={openCreator} chooseTag={chooseTag} playReel={playReel} openPlace={openPlace} />
        ) : !hasResults ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <SearchIcon className="mb-4 h-9 w-9 text-primary" />
            <h2 className="text-base font-bold text-foreground">No matches for “{query}”</h2>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Try a dancer, crew, style, city, or hashtag such as #cypher.</p>
            <button type="button" onClick={() => chooseTag("cypher")} className="mt-5 rounded-full bg-primary px-5 py-2 text-xs font-bold text-primary-foreground">Explore #cypher</button>
          </div>
        ) : (
          <div className="space-y-6">
            {(activeTab === "top" || activeTab === "people") && results.profiles.length ? (
              <ResultSection title={activeTab === "people" ? "Users & Crews" : "Creators first"}>
                <div className="space-y-2">
                  {results.profiles.map((profile) => (
                    <CreatorCard key={profile.creator.id} profile={profile} following={followedCreatorIds.includes(profile.creator.id)} open={() => openCreator(profile.creator.id)} follow={() => toggleFollow(profile.creator.id)} />
                  ))}
                </div>
              </ResultSection>
            ) : null}

            {(activeTab === "top" || activeTab === "tags") && results.tags.length ? (
              <ResultSection title="Hashtag directory">
                <div className="grid grid-cols-2 gap-2">
                  {results.tags.map((entry) => <TagCard key={entry.tag} entry={entry} onClick={() => chooseTag(entry.tag)} />)}
                </div>
              </ResultSection>
            ) : null}

            {(activeTab === "top" || activeTab === "reels" || activeTab === "posts") && mediaItems.length ? (
              <ResultSection title={activeTab === "posts" ? "Posts" : activeTab === "reels" ? "Reels" : "Reels & posts"}>
                <div className="grid grid-cols-2 gap-2">
                  {mediaItems.map((media) => media.kind === "reel" ? (
                    <ReelTile key={media.key} reel={media.reel} onClick={() => playReel(media.reel)} />
                  ) : (
                    <PostTile key={media.key} item={media.item} onClick={() => setSelectedPost(media.item)} />
                  ))}
                </div>
              </ResultSection>
            ) : null}

            {(activeTab === "top" || activeTab === "places") && results.places.length ? (
              <ResultSection title="Places & events">
                <div className="space-y-2">{results.places.map((place) => <PlaceCard key={place.id} place={place} onClick={() => openPlace(place)} />)}</div>
              </ResultSection>
            ) : null}
          </div>
        )}
        <p className="mt-8 text-center text-[10px] leading-relaxed text-muted-foreground">Sample directory plus your session uploads.<br />Recent searches stay on this device.</p>
      </div>

      {selectedPost ? <PostViewer item={selectedPost} reels={reels} close={() => setSelectedPost(null)} openCreator={() => openCreator(selectedPost.profile.creator.id)} showToast={showToast} /> : null}
    </section>
  )
}

function BrowseDirectory({ recent, clearRecent, chooseRecent, profiles, tags, places, openCreator, chooseTag, openPlace }: {
  recent: string[]
  clearRecent: () => void
  chooseRecent: (query: string) => void
  profiles: CreatorProfile[]
  tags: TagDirectoryEntry[]
  places: MapMarker[]
  openCreator: (id: string) => void
  chooseTag: (tag: string) => void
  openPlace: (place: MapMarker) => void
}) {
  return <div className="space-y-6">
    {recent.length ? <ResultSection title="Recent searches" action={<button type="button" onClick={clearRecent} className="text-[11px] font-bold text-primary">Clear</button>}>
      <div className="flex flex-wrap gap-2">{recent.map((item) => <button key={item} type="button" onClick={() => chooseRecent(item)} className="rounded-full border border-border bg-secondary px-3 py-2 text-xs text-foreground">{item}</button>)}</div>
    </ResultSection> : null}
    <ResultSection title="Suggested artists & crews">
      <div className="space-y-1">{profiles.map((profile) => <button key={profile.creator.id} type="button" onClick={() => openCreator(profile.creator.id)} className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-secondary">
        <Avatar profile={profile} /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold text-foreground">{profile.creator.displayName}</span><span className="block truncate text-xs text-muted-foreground">@{profile.creator.handle} · {profile.crew ?? profile.location ?? "Dancer"}</span></span><ChevronLeftIcon className="h-4 w-4 rotate-180 text-muted-foreground" />
      </button>)}</div>
    </ResultSection>
    <ResultSection title="Trending hashtags">
      <div className="grid grid-cols-2 gap-2">{tags.map((entry) => <TagCard key={entry.tag} entry={entry} onClick={() => chooseTag(entry.tag)} />)}</div>
    </ResultSection>
    <ResultSection title="Browse places">
      <div className="space-y-2">{places.map((place) => <PlaceCard key={place.id} place={place} onClick={() => openPlace(place)} />)}</div>
    </ResultSection>
  </div>
}

function Suggestions({ query, results, submit, openCreator, chooseTag, playReel, openPlace }: {
  query: string
  results: ReturnType<typeof searchJams>
  submit: () => void
  openCreator: (id: string) => void
  chooseTag: (tag: string) => void
  playReel: (reel: Reel) => void
  openPlace: (place: MapMarker) => void
}) {
  return <div>
    <button type="button" onClick={submit} className="flex w-full items-center gap-3 border-b border-border px-2 py-4 text-left text-sm font-semibold text-foreground"><SearchIcon className="h-4 w-4 text-primary" />Search for “{query}”</button>
    <p className="mb-2 mt-5 text-[11px] font-black uppercase tracking-widest text-muted-foreground">Suggestions</p>
    <div className="divide-y divide-border">
      {results.profiles.slice(0, 3).map((profile) => <button key={profile.creator.id} type="button" onClick={() => openCreator(profile.creator.id)} className="flex w-full items-center gap-3 py-3 text-left"><Avatar profile={profile} small /><span className="min-w-0"><span className="block truncate text-sm font-bold text-foreground">{profile.creator.displayName}</span><span className="block text-xs text-muted-foreground">@{profile.creator.handle}</span></span></button>)}
      {results.tags.slice(0, 4).map((entry) => <button key={entry.tag} type="button" onClick={() => chooseTag(entry.tag)} className="flex w-full items-center gap-3 py-3 text-left"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary font-bold text-primary">#</span><span className="text-sm font-semibold text-foreground">#{entry.tag}<span className="ml-2 text-xs font-normal text-muted-foreground">{entry.count} clips & posts</span></span></button>)}
      {results.reels.slice(0, 2).map((reel) => <button key={reel.id} type="button" onClick={() => playReel(reel)} className="flex w-full items-center gap-3 py-3 text-left"><ReelsIcon className="h-5 w-5 text-gold" /><span className="min-w-0"><span className="block truncate text-sm font-semibold text-foreground">{reel.title}</span><span className="block text-xs text-muted-foreground">Reel · @{reel.creator.handle}</span></span></button>)}
      {results.places.slice(0, 2).map((place) => <button key={place.id} type="button" onClick={() => openPlace(place)} className="flex w-full items-center gap-3 py-3 text-left"><PinIcon className="h-5 w-5 text-accent" /><span className="text-sm font-semibold text-foreground">{place.title}</span></button>)}
    </div>
    {!results.profiles.length && !results.tags.length && !results.reels.length && !results.places.length ? <p className="py-8 text-center text-xs text-muted-foreground">Press Enter to search all posts and places.</p> : null}
  </div>
}

function ResultSection({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return <section><div className="mb-3 flex items-center justify-between"><h2 className="text-xs font-black uppercase tracking-[0.14em] text-foreground">{title}</h2>{action}</div>{children}</section>
}

function Avatar({ profile, small = false }: { profile: CreatorProfile; small?: boolean }) {
  return <span className={`flex ${small ? "h-9 w-9" : "h-11 w-11"} shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/50 bg-secondary text-xs font-bold text-foreground`}>
    {profile.creator.avatarUrl ? <img src={profile.creator.avatarUrl} alt="" width={44} height={44} loading="lazy" className="h-full w-full object-cover" /> : profile.creator.initials}
  </span>
}

function CreatorCard({ profile, following, open, follow }: { profile: CreatorProfile; following: boolean; open: () => void; follow: () => void }) {
  const own = profile.creator.id === "me"
  return <article className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
    <button type="button" onClick={open} className="flex min-w-0 flex-1 items-center gap-3 text-left"><Avatar profile={profile} /><span className="min-w-0"><span className="block truncate text-sm font-bold text-foreground">{profile.creator.displayName}</span><span className="block truncate text-xs text-muted-foreground">@{profile.creator.handle}</span><span className="mt-0.5 block truncate text-[10px] text-primary">{profile.crew ?? profile.location ?? "JAMS dancer"}</span></span></button>
    <button type="button" onClick={own ? open : follow} className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold ${following || own ? "border border-border bg-secondary text-foreground" : "bg-primary text-primary-foreground"}`}>{own ? "View" : following ? "Following" : "Follow"}</button>
  </article>
}

function TagCard({ entry, onClick }: { entry: TagDirectoryEntry; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="rounded-xl border border-border bg-card p-3 text-left transition-colors hover:border-primary"><span className="block truncate text-sm font-bold text-primary">#{entry.tag}</span><span className="mt-1 block text-[10px] text-muted-foreground">{entry.count} clips & posts</span></button>
}

function PlaceCard({ place, onClick }: { place: MapMarker; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-3 text-left hover:border-primary"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary"><PinIcon className="h-5 w-5" /></span><span className="min-w-0"><span className="block truncate text-sm font-bold text-foreground">{place.title}</span><span className="mt-0.5 block truncate text-[11px] text-muted-foreground">{place.time ?? place.host}</span></span></button>
}

function ReelTile({ reel, onClick }: { reel: Reel; onClick: () => void }) {
  return <button type="button" onClick={onClick} aria-label={`Play ${reel.title}`} className="relative aspect-[4/5] overflow-hidden rounded-xl border border-border bg-card text-left">
    {reel.posterUrl ? <img src={reel.posterUrl} alt="" width={400} height={500} loading="lazy" className="absolute inset-0 h-full w-full object-cover" /> : <span className="absolute inset-0" style={{ background: reel.gradient }} />}
    <span className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
    <span className="absolute right-2 top-2 rounded-full bg-background/75 p-1.5 text-gold"><ReelsIcon className="h-4 w-4" /></span>
    {reel.isLive ? <span className="absolute left-2 top-2 rounded-full bg-live px-2 py-1 text-[9px] font-black text-live-foreground">LIVE</span> : null}
    <span className="absolute inset-x-2 bottom-2"><span className="line-clamp-2 text-xs font-bold text-foreground">{reel.title}</span><span className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground"><HeartIcon className="h-3 w-3" />{formatCount(reel.likes)} · @{reel.creator.handle}</span></span>
  </button>
}

function PostTile({ item, onClick }: { item: SearchPost; onClick: () => void }) {
  const { post, profile } = item
  return <button type="button" onClick={onClick} aria-label={`Open post by @${profile.creator.handle}`} className="relative aspect-[4/5] overflow-hidden rounded-xl border border-border bg-card text-left">
    {post.imageUrl ? <img src={post.imageUrl} alt="" width={400} height={500} loading="lazy" className="absolute inset-0 h-full w-full object-cover" /> : <span className="absolute inset-0" style={{ background: post.gradient }} />}
    <span className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
    {post.isReel ? <span className="absolute right-2 top-2 rounded-full bg-background/75 p-1.5 text-gold"><ReelsIcon className="h-4 w-4" /></span> : null}
    <span className="absolute inset-x-2 bottom-2"><span className="line-clamp-2 text-xs font-bold text-foreground">{post.caption ?? `Moment by @${profile.creator.handle}`}</span><span className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground"><HeartIcon className="h-3 w-3" />{formatCount(post.likes)} · {post.isReel ? "Reel" : "Post"}</span></span>
  </button>
}

function PostViewer({ item, reels, close, openCreator, showToast }: { item: SearchPost; reels: Reel[]; close: () => void; openCreator: () => void; showToast: (message: string) => void }) {
  const { post, profile } = item
  const [muted, setMuted] = useReelsMuted()
  const [liked, setLiked] = useState(false)
  const videoUrl = post.videoUrl ?? reels.find((reel) => reel.creator.id === profile.creator.id && reel.videoUrl)?.videoUrl
  async function share() {
    const message = shareToastText(await shareLink({ title: `Post by @${profile.creator.handle}`, url: appUrl(`/?profile=${profile.creator.id}&post=${post.id}`) }))
    if (message) showToast(message)
  }
  return <div role="dialog" aria-label={`Post by @${profile.creator.handle}`} className="absolute inset-0 z-[80] flex flex-col bg-background">
    <header className="flex shrink-0 items-center gap-2 border-b border-border bg-surface px-3 py-3"><button type="button" onClick={close} aria-label="Close post" className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-foreground"><ChevronLeftIcon className="h-5 w-5" /></button><button type="button" onClick={openCreator} className="min-w-0 flex-1 truncate text-left text-sm font-bold text-foreground">@{profile.creator.handle}</button><button type="button" onClick={share} aria-label="Share post" className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-foreground"><ShareIcon className="h-4 w-4" /></button></header>
    <div className="relative flex-1 overflow-hidden bg-black">
      {videoUrl ? <video src={videoUrl} poster={post.imageUrl} autoPlay muted={muted} loop playsInline className="h-full w-full object-contain" /> : post.imageUrl ? <img src={post.imageUrl} alt={post.caption ?? `Post by ${profile.creator.displayName}`} className="h-full w-full object-contain" /> : <span className="absolute inset-0" style={{ background: post.gradient }} />}
      {videoUrl ? <button type="button" onClick={() => setMuted(!muted)} aria-label={muted ? "Unmute post" : "Mute post"} className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-background/75 text-foreground">{muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}</button> : null}
    </div>
    <footer className="shrink-0 border-t border-border bg-surface p-4"><button type="button" onClick={() => setLiked(!liked)} aria-label="Like post" aria-pressed={liked} className={`mb-2 flex items-center gap-2 text-xs font-bold ${liked ? "text-accent" : "text-foreground"}`}><HeartIcon className="h-5 w-5" />{formatCount(post.likes + (liked ? 1 : 0))} likes</button><p className="text-xs leading-relaxed text-muted-foreground"><span className="font-bold text-foreground">@{profile.creator.handle}</span> {post.caption ?? "Moments from the jam."}</p></footer>
  </div>
}
