import { useState } from "react"

import { createChatRoom, type NewChatRoom } from "@/lib/jams/chat"
import type { ChatChannel, RoomAccess } from "@/lib/jams/types"
import { BottomSheet } from "../bottom-sheet"
import { useJams } from "../jams-context"

const ICONS = ["#", "🔥", "🎧", "📍", "🛠️"]
const ACCESS: { id: RoomAccess; title: string; description: string }[] = [
  { id: "open", title: "Open Community", description: "Anyone can join and chat." },
  { id: "staff", title: "Staff & Artists", description: "Organizers, judges, DJs, MCs and gate staff." },
  { id: "organizers", title: "Organizers Only", description: "Only the Head Organizer role can enter." },
]

export function NewRoomSheet({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (room: ChatChannel) => void }) {
  const { showToast } = useJams()
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [icon, setIcon] = useState("#")
  const [access, setAccess] = useState<RoomAccess>("open")
  const [dialect, setDialect] = useState(false)
  const [advanced, setAdvanced] = useState(false)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return
    const input: NewChatRoom = { name, description, icon, access, dialect }
    const room = createChatRoom(input)
    setName("")
    setDescription("")
    setIcon("#")
    setAccess("open")
    setDialect(false)
    setAdvanced(false)
    onClose()
    onCreated(room)
    showToast("Room created on this device")
  }

  return (
    <BottomSheet open={open} title="Create a new room" description="Start a conversation for your crew, event or scene." onClose={onClose}>
      <form onSubmit={submit} className="no-scrollbar flex max-h-[460px] flex-col gap-4 overflow-y-auto pb-1">
        <label className="flex flex-col gap-1.5 text-xs font-bold text-foreground">
          Room name
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required placeholder="e.g. Friday night cypher" className="rounded-xl border border-border bg-background px-3 py-2.5 text-sm font-normal outline-none focus:border-primary" />
        </label>
        <label className="flex flex-col gap-1.5 text-xs font-bold text-foreground">
          Description
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={120} rows={2} placeholder="What is this room for?" className="resize-none rounded-xl border border-border bg-background px-3 py-2.5 text-sm font-normal outline-none focus:border-primary" />
        </label>
        <fieldset>
          <legend className="mb-2 text-xs font-bold text-foreground">Icon</legend>
          <div className="flex gap-2" role="radiogroup" aria-label="Room icon">
            {ICONS.map((item) => (
              <button key={item} type="button" role="radio" aria-checked={icon === item} aria-label={`Icon ${item}`} onClick={() => setIcon(item)} className={`flex h-10 w-10 items-center justify-center rounded-xl border text-lg ${icon === item ? "border-gold bg-gold/10" : "border-border bg-background"}`}>
                {item}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-xs font-bold text-foreground">Who can join?</legend>
          <div className="flex flex-col gap-2" role="radiogroup" aria-label="Room access">
            {ACCESS.map((option) => (
              <button key={option.id} type="button" role="radio" aria-checked={access === option.id} onClick={() => setAccess(option.id)} className={`rounded-xl border p-3 text-left ${access === option.id ? "border-primary bg-primary/10" : "border-border bg-background"}`}>
                <span className="block text-sm font-bold text-foreground">{option.title}</span>
                <span className="mt-0.5 block text-[11px] font-normal text-muted-foreground">{option.description}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <div className="rounded-xl border border-border bg-background p-3">
          <button type="button" onClick={() => setAdvanced((value) => !value)} aria-expanded={advanced} className="flex w-full items-center justify-between text-left text-xs font-bold text-foreground">
            Advanced · Use Dialect (optional)
            <span aria-hidden="true">{advanced ? "−" : "+"}</span>
          </button>
          {advanced ? (
            <label className="mt-3 flex items-start justify-between gap-3 border-t border-border pt-3">
              <span>
                <span className="block text-xs font-bold text-foreground">Dialect room</span>
                <span className="mt-1 block text-[11px] font-normal text-muted-foreground">Adds a sample Dialect badge. No wallet connection or encryption is enabled yet.</span>
              </span>
              <input type="checkbox" role="switch" checked={dialect} onChange={(e) => setDialect(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-primary" aria-label="Use Dialect for this room" />
            </label>
          ) : null}
        </div>
        <p className="text-[11px] leading-relaxed text-muted-foreground">Rooms, role locks and messages are saved only on this device. They are not shared with other users or secured by a server.</p>
        <button type="submit" disabled={!name.trim()} className="w-full rounded-xl bg-gradient-primary px-4 py-3 text-sm font-bold text-primary-foreground disabled:opacity-40">Create Room</button>
      </form>
    </BottomSheet>
  )
}
