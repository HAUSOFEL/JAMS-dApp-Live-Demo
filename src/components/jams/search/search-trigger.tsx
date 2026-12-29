import { useNavigate } from "@tanstack/react-router"
import { SearchIcon } from "../icons"

/** Opens the shared full-screen discovery view from Reels or any profile. */
export function SearchTrigger({ dark = false }: { dark?: boolean }) {
  const navigate = useNavigate({ from: "/" })
  return (
    <button
      type="button"
      aria-label="Search creators, reels, tags, and places"
      onClick={() => navigate({
        to: ".",
        search: (previous) => {
          const { q: _query, searchTab: _tab, ...rest } = previous
          return { ...rest, discover: "1" as const }
        },
      })}
      className={`flex w-full items-center gap-2 rounded-full border px-4 py-2 text-left backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-ring ${
        dark ? "border-white/10 bg-surface/80 text-white/50 hover:border-primary/60" : "border-border bg-surface/80 text-muted-foreground hover:border-primary/60"
      }`}
    >
      <SearchIcon className="h-4 w-4 shrink-0" />
      <span className="flex-1 text-xs">Search creators, reels, tags, and places...</span>
    </button>
  )
}
