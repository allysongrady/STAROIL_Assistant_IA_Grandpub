// Preferences store: notification toggles persisted in localStorage.
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type NotifPrefKey = 'recharge' | 'card' | 'anomaly' | 'claim' | 'campaign'

export type NotifPrefs = Record<NotifPrefKey, boolean>

interface PrefsState {
  notifPrefs: NotifPrefs
  setNotifPref: (key: NotifPrefKey, value: boolean) => void
}

export const usePrefsStore = create<PrefsState>()(
  persist(
    (set) => ({
      notifPrefs: {
        recharge: true,
        card: true,
        anomaly: true,
        claim: true,
        campaign: true,
      },
      setNotifPref: (key, value) =>
        set((state) => ({ notifPrefs: { ...state.notifPrefs, [key]: value } })),
    }),
    { name: 'star-oil-prefs' },
  ),
)
