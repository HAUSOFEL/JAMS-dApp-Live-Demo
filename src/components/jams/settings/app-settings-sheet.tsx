import { useEffect, useState } from "react"
import { Bell, ChevronRight, LockKeyhole, MapPin, RotateCcw, SlidersHorizontal, Volume2, WalletCards } from "lucide-react"
import { BottomSheet } from "../bottom-sheet"
import { useJams } from "../jams-context"
import { initialEdits } from "../edit-profile-sheet"
import { LocationSheet, useUserLocation } from "../map/location-picker"
import { useCreatorProfile } from "@/lib/jams/data"
import { getHub } from "@/lib/jams/location"
import {
  resetSampleData,
  useAppSettings,
  useProfileEdits,
  useReelsMuted,
  type NotificationPreferences,
} from "@/lib/jams/stores"

interface AppSettingsSheetProps {
  open: boolean
  onClose: () => void
  onBackupWallet: () => void
}

export function AppSettingsSheet({ open, onClose, onBackupWallet }: AppSettingsSheetProps) {
  const { showToast } = useJams()
  const [settings, updateSettings] = useAppSettings()
  const [muted, setMuted] = useReelsMuted()
  const [profileEdits, saveProfileEdits] = useProfileEdits()
  const ownProfile = useCreatorProfile("me")
  const { location, save: saveLocation } = useUserLocation()
  const [locationOpen, setLocationOpen] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)

  useEffect(() => {
    if (!open) {
      setConfirmReset(false)
      setLocationOpen(false)
    }
  }, [open])

  const hub = location ? getHub(location.hubId) : null
  const accuracy = location?.accuracy === "precise" ? "Precise" : location?.accuracy === "approximate" ? "Approximate" : location ? "Manual" : "Not set"

  function setNotification(key: keyof NotificationPreferences, value: boolean) {
    updateSettings({ notifications: { ...settings.notifications, [key]: value } })
  }

  function setListPrivacy(value: boolean) {
    if (!ownProfile) return
    saveProfileEdits({ ...initialEdits(ownProfile, profileEdits), privateFollowLists: value })
  }

  function confirmSampleReset() {
    if (!resetSampleData()) {
      showToast("Couldn't reset sample data on this device")
      return
    }
    window.location.reload()
  }

  return (
    <>
      <BottomSheet
        open={open}
        title="App Settings"
        description="Preferences saved on this device."
        onClose={onClose}
      >
        <div className="no-scrollbar max-h-[590px] space-y-5 overflow-y-auto overscroll-contain pb-2">
          <SettingsSection icon={<MapPin />} title="Discovery & location">
            <div className="rounded-xl border border-border bg-secondary p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground">{hub ? `${hub.city}, ${hub.country}` : "Choose your city"}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{accuracy} · Only your city choice is saved, never GPS coordinates.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setLocationOpen(true)}
                  aria-label="Change city and location accuracy"
                  className="flex shrink-0 items-center gap-1 rounded-full border border-primary px-3 py-1.5 text-[11px] font-bold text-primary"
                >
                  Change <ChevronRight className="h-3 w-3" />
                </button>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
                <span className="text-xs font-semibold text-foreground">Distance units</span>
                <div className="flex rounded-full border border-border bg-background p-0.5" role="radiogroup" aria-label="Distance units">
                  {(["km", "mi"] as const).map((unit) => (
                    <button
                      key={unit}
                      type="button"
                      role="radio"
                      aria-checked={settings.distanceUnit === unit}
                      onClick={() => updateSettings({ distanceUnit: unit })}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold ${settings.distanceUnit === unit ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
                    >
                      {unit === "km" ? "Kilometres" : "Miles"}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </SettingsSection>

          <SettingsSection icon={<Bell />} title="Notifications">
            <div className="divide-y divide-border rounded-xl border border-border bg-secondary px-3">
              <ToggleRow label="Live cyphers" checked={settings.notifications.live} onChange={(value) => setNotification("live", value)} />
              <ToggleRow label="Battle & On Deck alerts" checked={settings.notifications.battles} onChange={(value) => setNotification("battles", value)} />
              <ToggleRow label="Event reminders" checked={settings.notifications.events} onChange={(value) => setNotification("events", value)} />
              <ToggleRow label="Chat mentions" checked={settings.notifications.mentions} onChange={(value) => setNotification("mentions", value)} />
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">These choices are saved now. Push alerts aren't connected yet.</p>
          </SettingsSection>

          <SettingsSection icon={<LockKeyhole />} title="Privacy">
            <div className="rounded-xl border border-border bg-secondary px-3">
              <ToggleRow
                label="Keep follower & following lists private"
                checked={profileEdits?.privateFollowLists === true}
                onChange={setListPrivacy}
              />
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">Also available in Edit Profile. This is sample privacy, not server authorization.</p>
          </SettingsSection>

          <SettingsSection icon={<Volume2 />} title="Reels & playback">
            <div className="rounded-xl border border-border bg-secondary px-3">
              <ToggleRow label="Start Reels muted" checked={muted} onChange={setMuted} />
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">You can still unmute any reel with its speaker button.</p>
          </SettingsSection>

          <SettingsSection icon={<SlidersHorizontal />} title="Wallet & display">
            <div className="rounded-xl border border-border bg-secondary px-3">
              <ToggleRow
                label="Show crypto & Solana details"
                checked={settings.showCryptoDetails}
                onChange={(value) => updateSettings({ showCryptoDetails: value })}
              />
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">Show network, SOL balance and technical labels in Crew Portal.</p>
            <button
              type="button"
              onClick={onBackupWallet}
              className="mt-3 flex w-full items-center justify-between rounded-xl border border-gold/50 px-3 py-3 text-left text-xs font-bold text-gold"
            >
              <span className="flex items-center gap-2"><WalletCards className="h-4 w-4" /> Back up & export wallet</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </SettingsSection>

          <SettingsSection icon={<RotateCcw />} title="Device data & info">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full rounded-xl border border-accent/60 px-3 py-3 text-left text-xs font-bold text-accent"
              >
                Reset sample data
              </button>
            ) : (
              <div role="alert" className="rounded-xl border border-accent/60 bg-accent/10 p-3">
                <p className="text-xs font-bold text-foreground">Reset samples on this device?</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">Clears preferences, profile edits, passes, rooms, messages and highlights, then returns to sign-in. Your wallet stays here.</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setConfirmReset(false)} className="rounded-lg border border-border px-3 py-2 text-xs font-bold text-foreground">Cancel reset</button>
                  <button type="button" onClick={confirmSampleReset} className="rounded-lg bg-accent px-3 py-2 text-xs font-bold text-accent-foreground">Yes, reset samples</button>
                </div>
              </div>
            )}
            <div className="mt-3 rounded-xl border border-border bg-background/50 p-3 text-[11px] leading-relaxed text-muted-foreground">
              <p className="font-bold text-foreground">JAMS sample experience · v0.1</p>
              <p className="mt-1">Event, chat, notification and payment services are demonstrations until live services are connected.</p>
            </div>
          </SettingsSection>
        </div>
      </BottomSheet>

      <LocationSheet
        open={open && locationOpen}
        onClose={() => setLocationOpen(false)}
        onSave={(next) => {
          saveLocation(next)
          setLocationOpen(false)
          showToast("Location preference updated")
        }}
      />
    </>
  )
}

function SettingsSection({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex items-center gap-2 text-primary">
        <span className="[&>svg]:h-3.5 [&>svg]:w-3.5" aria-hidden="true">{icon}</span>
        <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{title}</h3>
      </div>
      {children}
    </section>
  )
}

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-12 items-center justify-between gap-4 py-2.5 text-xs font-semibold text-foreground">
      <span>{label}</span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-5 w-5 shrink-0 accent-primary"
      />
    </label>
  )
}
