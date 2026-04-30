// Two auth modes:
//   - 'dev'    : the legacy local-only picker (create/switch fake users via UI)
//   - 'instant': real magic-code auth via InstantDB
//
// The mode is chosen at build time. Set VITE_AUTH_MODE in the environment
// (defaults: 'dev' under `vite dev`, 'instant' under `vite build`).
export type AuthMode = 'dev' | 'instant'

function resolveMode(): AuthMode {
  const explicit = import.meta.env.VITE_AUTH_MODE as string | undefined
  if (explicit === 'dev' || explicit === 'instant') return explicit
  return import.meta.env.DEV ? 'dev' : 'instant'
}

export const AUTH_MODE: AuthMode = resolveMode()
