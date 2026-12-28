import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { DEFAULT_APP_SETTINGS, SAMPLE_RESET_KEYS, validateAppSettings } from "./stores"

describe("app settings", () => {
  test("saved preferences retain each notification choice and distance unit", () => {
    const saved = validateAppSettings({
      distanceUnit: "mi",
      showCryptoDetails: true,
      notifications: { live: false, battles: true, events: false, mentions: true },
    })
    assert.equal(saved?.distanceUnit, "mi")
    assert.equal(saved?.showCryptoDetails, true)
    assert.deepEqual(saved?.notifications, { live: false, battles: true, events: false, mentions: true })
  })

  test("malformed settings fall back to safe defaults", () => {
    assert.deepEqual(validateAppSettings(null), null)
    assert.deepEqual(validateAppSettings({ notifications: "yes" })?.notifications, DEFAULT_APP_SETTINGS.notifications)
  })

  test("sample reset never includes the embedded wallet", () => {
    assert.equal((SAMPLE_RESET_KEYS as readonly string[]).includes("jams.embeddedWallet"), false)
    assert.equal(SAMPLE_RESET_KEYS.includes("jams.customChatRooms"), true)
    assert.equal(SAMPLE_RESET_KEYS.includes("jams.chatMessages"), true)
  })
})
