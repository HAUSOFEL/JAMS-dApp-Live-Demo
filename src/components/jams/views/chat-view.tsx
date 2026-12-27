import { useEffect, useRef, useState } from "react"

import { canAccessRoom, roomAccessLabel, useChatRooms } from "@/lib/jams/chat"
import type { ChatChannel } from "@/lib/jams/types"
import { getCrewRole } from "@/lib/jams/crew-roles"
import { useJams } from "../jams-context"
import { ChatIcon, ExternalLinkIcon, PlusIcon } from "../icons"
import { ChatThread } from "./chat-thread"
import { NewRoomSheet } from "./new-room-sheet"

function LockedRoom({ channel, onBack }: { channel: ChatChannel; onBack: () => void }) {
  const { crewRole, openModal } = useJams()
  return (
    <div data-testid="locked-room" className="animate-fade-in">
      <button type="button" onClick={onBack} className="mb-4 rounded-lg bg-secondary px-3 py-2 text-xs font-bold text-foreground">← All rooms</button>
      <div className="rounded-2xl border border-gold/40 bg-surface-2 p-5 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gold/10 text-2xl" aria-hidden="true">🔒</span>
        <h2 className="mt-4 text-lg font-bold text-foreground">{channel.name}</h2>
        <p className="mt-2 text-sm text-muted-foreground">This room is locked to <span className="font-bold text-gold">{roomAccessLabel(channel)}</span>.</p>
        <p className="mt-3 text-xs text-muted-foreground">Your selected role: <span className="font-bold text-foreground">{getCrewRole(crewRole).title}</span></p>
        <button type="button" onClick={() => openModal("menu")} className="mt-5 w-full rounded-xl bg-gradient-primary px-4 py-3 text-sm font-bold text-primary-foreground">Switch role in Crew Portal</button>
        <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">Demo access only. Your selected role controls this preview; it is not real server permission.</p>
      </div>
    </div>
  )
}

export function ChatView() {
  const channels = useChatRooms()
  const { showToast, crewRole } = useJams()
  const [openId, setOpenId] = useState<string | null>(null)
  const [newRoomOpen, setNewRoomOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const open = channels.find((channel) => channel.id === openId)
  const openLocked = Boolean(open && !canAccessRoom(open, crewRole))

  useEffect(() => {
    if (!openId || openLocked) rootRef.current?.scrollIntoView({ block: "start" })
  }, [openId, openLocked])

  return (
    <div ref={rootRef} className="animate-fade-in">
      {open ? (
        canAccessRoom(open, crewRole) ? <ChatThread key={open.id} channel={open} onBack={() => setOpenId(null)} /> : <LockedRoom channel={open} onBack={() => setOpenId(null)} />
      ) : (
        <>
          <div className="mb-4 rounded-2xl border border-border bg-surface-2 p-4">
            <div className="mb-3 flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary"><ChatIcon className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold">Dialect Messaging</span>
                  <span className="rounded-full border border-primary/40 px-2 py-0.5 text-[10px] font-bold text-primary">Sample preview</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">Optional wallet-based rooms for Web3 users. Standard rooms need no crypto setup.</p>
              </div>
            </div>
            <button type="button" onClick={() => showToast("Dialect is not connected yet — rooms are device-only samples")} className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-secondary py-2.5 text-xs font-bold text-foreground transition-colors hover:bg-accent">
              About Dialect Rooms <ExternalLinkIcon className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Community Channels</h2>
            <button type="button" onClick={() => setNewRoomOpen(true)} className="flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-primary px-3 py-2 text-xs font-bold text-primary-foreground">
              <PlusIcon className="h-3.5 w-3.5" /> New Room
            </button>
          </div>

          {channels.map((channel) => (
            <button key={channel.id} type="button" onClick={() => setOpenId(channel.id)} className={`mb-2.5 flex w-full items-center gap-3.5 rounded-2xl border bg-surface-2 p-4 text-left transition-colors hover:bg-accent ${channel.highlighted ? "border-l-[3px] border-l-primary border-y-border border-r-border" : "border-border"}`}>
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg font-extrabold ${channel.highlighted ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground"}`}>{channel.icon}</span>
              <span className="min-w-0 flex-1">
                <span className={`mb-1 block truncate text-sm font-bold ${channel.highlighted ? "text-primary" : "text-foreground"}`}>{channel.name}</span>
                <span className="block text-xs text-muted-foreground">{channel.description}{channel.membersOnline ? ` • ${channel.membersOnline} online` : ""}</span>
                {channel.access && channel.access !== "open" || channel.dialect ? (
                  <span className="mt-2 flex flex-wrap gap-1.5">
                    {channel.access && channel.access !== "open" ? <span className="rounded-full border border-gold/40 px-2 py-0.5 text-[10px] font-bold text-gold">🔒 {roomAccessLabel(channel)}</span> : null}
                    {channel.dialect ? <span className="rounded-full border border-primary/40 px-2 py-0.5 text-[10px] font-bold text-primary">Dialect sample</span> : null}
                  </span>
                ) : null}
              </span>
            </button>
          ))}
        </>
      )}
      <NewRoomSheet open={newRoomOpen} onClose={() => setNewRoomOpen(false)} onCreated={(room) => setOpenId(room.id)} />
    </div>
  )
}
