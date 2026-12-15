// Legacy location of the auth store.
//
// The application has a single canonical auth store: `@/store/auth`. This file
// used to declare a *second* store persisted under the same key
// (`star-oil-auth`), which could desynchronise from the store the UI reads:
//   - `authService` writes/reads this store,
//   - layouts, guards and queries read `@/store/auth`,
//   - after a "remember me = false" reload the two copies could disagree, so
//     `authService.updateCurrentUser()` could throw "Not authenticated."
//
// It now simply re-exports the canonical store so every consumer — including
// `authService` — shares the exact same state (user, tokens, `setUser`, ...).
export { useAuthStore } from '@/store/auth'
