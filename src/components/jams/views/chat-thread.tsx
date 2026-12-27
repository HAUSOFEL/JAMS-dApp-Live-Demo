import { useEffect, useRef, useState } from "react"

import { roomAccessLabel, useRoomMessages } from "@/lib/jams/chat"
import type { ChatChannel } from "@/lib/jams/types"

const QUICK = ["🔥", "🙌", "Pulling up!", "Where at?"]

export function ChatThread({ channel, onBack }: { channel: ChatChannel; onBack: () => void }) {
  const { messages, send } = useRoomMessages(channel.id)
  const [draft, setDraft] = useState("")
  const [joined, setJoined] = useState(true)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" })
  }, [messages])

  const submit = (text: string) => {
    if (!text.trim()) return
    send(text)
    setDraft("")
  }

  return (
    <div className="flex animate-fade-in flex-col">
      <div className="sticky top-0 z-10 -mx-1 mb-3 flex items-center gap-3 rounded-2xl border border-border bg-surface-2 p-3">
        <button type="button" onClick={onBack} aria-label="Back to channels" className="rounded-lg bg-secondary px-2.5 py-1.5 text-sm font-bold">←</button>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 font-extrabold text-primary">{channel.icon}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">{channel.name}</p>
          <p className="truncate text-[11px] text-muted-foreground">{channel.membersOnline ?? 12} online · {roomAccessLabel(channel)}</p>
        </div>
        <button type="button" onClick={() => setJoined((value) => !value)} className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${joined ? "bg-secondary text-muted-foreground" : "bg-gradient-primary text-primary-foreground"}`}>
          {joined ? "Joined" : "Join"}
        </button>
      </div>

      {channel.access && channel.access !== "open" ? <p className="mb-3 rounded-xl border border-gold/40 bg-gold/10 p-3 text-xs text-gold">🔒 Locked room · {roomAccessLabel(channel)}</p> : null}
      {channel.dialect ? <p className="mb-3 rounded-xl border border-primary/40 bg-primary/10 p-3 text-xs text-primary">Dialect sample room · No wallet messaging is connected.</p> : null}

      <div className="space-y-2.5 pb-3">
        {messages.map((message) => message.pinned ? (
          <div key={message.id} className="rounded-xl border border-gold/40 bg-gold/10 p-3 text-xs">
            <span className="font-bold text-gold">📌 {message.author}</span>
            <p className="mt-1 text-foreground">{message.text}</p>
          </div>
        ) : (
          <div key={message.id} className={`flex flex-col ${message.mine ? "items-end" : "items-start"}`}>
            <span className="mb-0.5 text-[10px] text-muted-foreground">{message.author} · {message.time}</span>
            <p className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm ${message.mine ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-surface-2 text-foreground"}`}>{message.text}</p>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {joined ? (
        <div className="sticky bottom-0 bg-background pb-1 pt-2">
          <div className="mb-2 flex gap-1.5 overflow-x-auto">
            {QUICK.map((reply) => <button key={reply} type="button" onClick={() => submit(reply)} className="shrink-0 rounded-full border border-border px-3 py-1 text-xs">{reply}</button>)}
          </div>
          <form onSubmit={(event) => { event.preventDefault(); submit(draft) }} className="flex gap-2">
            <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={`Message ${channel.name}`} aria-label="Message" maxLength={500} className="min-w-0 flex-1 rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm outline-none focus:border-primary" />
            <button type="submit" disabled={!draft.trim()} className="rounded-xl bg-gradient-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-40">Send</button>
          </form>
          <p className="mt-2 text-center text-[10px] text-muted-foreground">Device-only sample · Messages are not delivered to other users.</p>
        </div>
      ) : <p className="rounded-xl bg-surface-2 p-3 text-center text-xs text-muted-foreground">Join this channel to send messages.</p>}
    </div>
  )
}
