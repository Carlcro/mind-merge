// Swappable user identity. Two modes (see authMode.ts):
//   - 'dev'    : localStorage-backed picker, multiple fake users on one device
//   - 'instant': real magic-code auth, identity is the linked profile of the
//                signed-in `$users` row
//
// Everything downstream consumes only `useCurrentUserId` / `useCurrentUser`,
// so route components don't need to know which mode is active.

import { useCallback, useEffect, useRef, useState } from 'react'
import { id } from '@instantdb/react'
import { db } from '../../lib/instant'
import { Avatar, toneFromName } from '../../components/primitives'
import { AUTH_MODE } from './authMode'

const STORAGE_KEY = 'mindMerge.currentUserId'

function readStoredId(): string | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function writeStoredId(id: string | null) {
  if (typeof window === 'undefined') return
  try {
    if (id == null) window.localStorage.removeItem(STORAGE_KEY)
    else window.localStorage.setItem(STORAGE_KEY, id)
  } catch {
    /* ignore */
  }
}

const listeners = new Set<() => void>()
function notify() {
  for (const fn of listeners) fn()
}

// Dev-mode only — switching identity in prod happens via sign-in/out.
export function setCurrentUserId(id: string | null) {
  if (AUTH_MODE !== 'dev') return
  writeStoredId(id)
  notify()
}

function useDevCurrentUserId(): string | null {
  const [id, setId] = useState<string | null>(() => readStoredId())

  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const fromUrl = params.get('user')
    if (fromUrl) {
      writeStoredId(fromUrl)
      setId(fromUrl)
      params.delete('user')
      const qs = params.toString()
      const newUrl = window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash
      window.history.replaceState({}, '', newUrl)
    }
    const onChange = () => setId(readStoredId())
    listeners.add(onChange)
    window.addEventListener('storage', onChange)
    return () => {
      listeners.delete(onChange)
      window.removeEventListener('storage', onChange)
    }
  }, [])

  return id
}

// In instant mode the "current user id" is the id of the profile (`users`
// row) linked to the signed-in `$users` row. Until both the auth and the
// profile lookup resolve we return null. SignInGate ensures children don't
// render in the meantime.
function useInstantCurrentUserId(): string | null {
  const { user } = db.useAuth()
  const { data } = db.useQuery(
    user ? { $users: { $: { where: { id: user.id } }, profile: {} } } : null,
  )
  if (!user) return null
  return data?.$users?.[0]?.profile?.id ?? null
}

export function useCurrentUserId(): string | null {
  // The two hooks have stable call signatures across renders because
  // AUTH_MODE is fixed at build time, so this conditional doesn't violate
  // the rules of hooks.
  if (AUTH_MODE === 'instant') return useInstantCurrentUserId()
  return useDevCurrentUserId()
}

export function useCurrentUser() {
  const userId = useCurrentUserId()
  const { data, isLoading } = db.useQuery(
    userId ? { users: { $: { where: { id: userId } } } } : null,
  )
  const user = data?.users?.[0] ?? null
  return { userId, user, isLoading: !!userId && isLoading }
}

// Compact picker chip that opens a popover. Used in screen headers.
// In dev mode: switch/create test users.
// In instant mode: show the signed-in display name and a sign-out button.
export function UserPickerChip() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement | null>(null)
  const { user } = useCurrentUser()

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  const name = user?.displayName ?? 'pick user'

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="chip"
        style={{
          cursor: 'pointer',
          padding: '6px 10px 6px 6px',
          gap: 8,
          background: user ? 'rgba(241,197,203,0.14)' : undefined,
          borderColor: user ? 'rgba(241,197,203,0.3)' : undefined,
          color: user ? 'var(--pink-300)' : undefined,
        }}
      >
        {user ? (
          <Avatar name={user.displayName} tone={toneFromName(user.displayName)} size={26} />
        ) : (
          <span
            style={{
              width: 26,
              height: 26,
              borderRadius: '50%',
              background: 'var(--navy-700)',
              border: '1px solid var(--line)',
            }}
          />
        )}
        <span style={{ fontWeight: 700 }}>{name}</span>
        <span style={{ opacity: 0.6, fontSize: 10 }}>{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            zIndex: 50,
            minWidth: 240,
          }}
        >
          {AUTH_MODE === 'instant' ? (
            <SignedInPanel onClose={() => setOpen(false)} />
          ) : (
            <PickerPanel onClose={() => setOpen(false)} />
          )}
        </div>
      )}
    </div>
  )
}

function SignedInPanel({ onClose }: { onClose: () => void }) {
  const { user: authUser } = db.useAuth()
  const { user: profile } = useCurrentUser()
  const [signingOut, setSigningOut] = useState(false)
  const signOut = async () => {
    setSigningOut(true)
    try {
      await db.auth.signOut()
      onClose()
    } finally {
      setSigningOut(false)
    }
  }
  return (
    <div
      className="surf"
      style={{
        padding: 14,
        background: 'var(--navy-800)',
        border: '1px solid var(--line)',
        boxShadow: '0 18px 40px -10px rgba(0,0,0,0.6)',
      }}
    >
      <div className="eyebrow" style={{ marginBottom: 8 }}>signed in as</div>
      {profile && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <Avatar
            name={profile.displayName}
            tone={toneFromName(profile.displayName)}
            size={32}
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: 14 }}>{profile.displayName}</div>
            <div
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: 'var(--text-dim)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {authUser?.email}
            </div>
          </div>
        </div>
      )}
      <hr className="hr" style={{ margin: '12px 0' }} />
      <button
        type="button"
        onClick={signOut}
        disabled={signingOut}
        className="btn"
        style={{ width: '100%', fontSize: 13, padding: '8px 12px' }}
      >
        {signingOut ? 'signing out…' : 'sign out'}
      </button>
    </div>
  )
}

function PickerPanel({ onClose }: { onClose: () => void }) {
  const currentId = useCurrentUserId()
  const { data, isLoading } = db.useQuery({ users: {} })
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')

  const createUser = useCallback(async () => {
    const name = newName.trim()
    if (!name) return
    setCreating(true)
    try {
      const newId = id()
      await db.transact(
        db.tx.users[newId].update({
          displayName: name,
          createdAt: Date.now(),
        }),
      )
      setNewName('')
      setCurrentUserId(newId)
      onClose()
    } finally {
      setCreating(false)
    }
  }, [newName, onClose])

  return (
    <div
      className="surf"
      style={{
        padding: 14,
        background: 'var(--navy-800)',
        border: '1px solid var(--line)',
        boxShadow: '0 18px 40px -10px rgba(0,0,0,0.6)',
      }}
    >
      <div className="eyebrow" style={{ marginBottom: 8 }}>switch user</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 200, overflowY: 'auto' }}>
        {isLoading && <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>loading…</div>}
        {data?.users?.map((u) => (
          <button
            key={u.id}
            type="button"
            onClick={() => {
              setCurrentUserId(u.id)
              onClose()
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '8px 8px',
              background: u.id === currentId ? 'rgba(241,197,203,0.12)' : 'transparent',
              border: u.id === currentId ? '1.5px solid rgba(241,197,203,0.4)' : '1.5px solid transparent',
              borderRadius: 12,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <Avatar name={u.displayName} tone={toneFromName(u.displayName)} size={28} />
            <span style={{ fontWeight: 700, fontSize: 14 }}>{u.displayName}</span>
            {u.id === currentId && (
              <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--pink-300)' }}>•</span>
            )}
          </button>
        ))}
        {!isLoading && (data?.users?.length ?? 0) === 0 && (
          <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>no users yet</div>
        )}
      </div>
      <hr className="hr" style={{ margin: '12px 0' }} />
      <div className="eyebrow" style={{ marginBottom: 8 }}>create test user</div>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') createUser()
          }}
          placeholder="name"
          style={{
            flex: 1,
            padding: '8px 12px',
            borderRadius: 12,
            border: '1.5px solid var(--line)',
            background: 'rgba(255,255,255,0.04)',
            color: 'var(--paper)',
            fontWeight: 700,
            fontSize: 13,
          }}
        />
        <button
          type="button"
          onClick={createUser}
          disabled={creating || !newName.trim()}
          className="btn btn-primary"
          style={{ padding: '8px 12px', fontSize: 13 }}
        >
          add
        </button>
      </div>
    </div>
  )
}
