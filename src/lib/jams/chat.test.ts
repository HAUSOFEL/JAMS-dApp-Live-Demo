import assert from "node:assert/strict"
import test from "node:test"

import { canAccessRoom, validateChatRooms } from "./chat"
import type { ChatChannel } from "./types"

const room = (access: ChatChannel["access"]): ChatChannel => ({ id: "room-test", name: "test", description: "", ...(access ? { access } : {}) })

test("open rooms welcome dancers and crew", () => {
  assert.equal(canAccessRoom(room("open"), "dancer"), true)
  assert.equal(canAccessRoom(room(undefined), "organizer"), true)
})

test("organizer rooms exclude every other role", () => {
  assert.equal(canAccessRoom(room("organizers"), "organizer"), true)
  for (const role of ["judge", "dj_mc", "gate", "dancer"] as const) {
    assert.equal(canAccessRoom(room("organizers"), role), false)
  }
})

test("staff rooms include crew roles and exclude dancers", () => {
  for (const role of ["organizer", "judge", "dj_mc", "gate"] as const) {
    assert.equal(canAccessRoom(room("staff"), role), true)
  }
  assert.equal(canAccessRoom(room("staff"), "dancer"), false)
})

test("stored rooms are validated and unsafe fields are discarded", () => {
  const rooms = validateChatRooms([
    { id: "room-good", name: "  Cypher crew  ", description: "Local", access: "staff", dialect: true },
    { id: "not-custom", name: "Bad id" },
    { id: "room-bad-access", name: "Fallback", access: "secret" },
  ])
  assert.equal(rooms?.length, 2)
  assert.equal(rooms?.[0]?.name, "Cypher crew")
  assert.equal(rooms?.[0]?.access, "staff")
  assert.equal(rooms?.[1]?.access, "open")
  assert.equal(validateChatRooms("bad"), null)
})
