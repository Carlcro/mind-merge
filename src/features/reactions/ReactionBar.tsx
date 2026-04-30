import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { id } from '@instantdb/react'
import { db } from '../../lib/instant'

const QUICK_EMOJIS = ['👍', '😍', '😂', '😱', '😡', '💡', '🤔', '😢'] as const

export type TargetSlot = 'player1' | 'player2'

export type ReactionData = {
  id: string
  emoji: string
  createdAt: number
  targetSlot?: string | null
  fromUser?: { id: string } | null
}

type Group = { emoji: string; count: number; mineId: string | null }

type Align = 'left' | 'center' | 'right'

function groupReactions(
  reactions: ReactionData[],
  userId: string,
  targetSlot: TargetSlot,
): Group[] {
  const map = new Map<string, Group>()
  for (const r of reactions) {
    if (r.targetSlot !== targetSlot) continue
    const existing = map.get(r.emoji)
    const isMine = r.fromUser?.id === userId
    if (existing) {
      existing.count += 1
      if (isMine && !existing.mineId) existing.mineId = r.id
    } else {
      map.set(r.emoji, {
        emoji: r.emoji,
        count: 1,
        mineId: isMine ? r.id : null,
      })
    }
  }
  return [...map.values()]
}

function useReactionToggle({
  roundId,
  currentUserId,
  targetSlot,
  onAdd,
}: {
  roundId: string
  currentUserId: string
  targetSlot: TargetSlot
  onAdd?: (emoji: string) => void
}) {
  return useCallback(
    async (emoji: string, mineId: string | null) => {
      if (mineId) {
        await db.transact(db.tx.reactions[mineId].delete())
        return
      }
      const newId = id()
      await db.transact(
        db.tx.reactions[newId]
          .update({ emoji, targetSlot, createdAt: Date.now() })
          .link({ round: roundId, fromUser: currentUserId }),
      )
      onAdd?.(emoji)
    },
    [roundId, currentUserId, targetSlot, onAdd],
  )
}

// Wraps a Word with click-to-react: tap the word to open a popover anchored
// underneath it. The popover offers the quick-emoji set; picking one toggles
// the current user's reaction on this word slot.
export function ReactableWord({
  roundId,
  reactions,
  currentUserId,
  targetSlot,
  popoverAlign = 'left',
  onReact,
  children,
}: {
  roundId: string
  reactions: ReactionData[]
  currentUserId: string
  targetSlot: TargetSlot
  popoverAlign?: Align
  onReact?: (emoji: string) => void
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLSpanElement | null>(null)
  const toggle = useReactionToggle({
    roundId,
    currentUserId,
    targetSlot,
    onAdd: onReact,
  })
  const groups = useMemo(
    () => groupReactions(reactions, currentUserId, targetSlot),
    [reactions, currentUserId, targetSlot],
  )

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  return (
    <span
      ref={wrapRef}
      style={{ position: 'relative', display: 'inline-flex' }}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setOpen((o) => !o)
        }}
        aria-label="react to word"
        style={{
          background: 'transparent',
          border: 'none',
          padding: 0,
          margin: 0,
          cursor: 'pointer',
          color: 'inherit',
          font: 'inherit',
          display: 'inline-flex',
          alignItems: 'baseline',
        }}
      >
        {children}
      </button>
      {open && (
        <ReactionPopover
          align={popoverAlign}
          onPick={(emoji) => {
            const mineId = groups.find((g) => g.emoji === emoji)?.mineId ?? null
            void toggle(emoji, mineId)
            setOpen(false)
          }}
        />
      )}
    </span>
  )
}

// Standalone display of existing reactions for a slot. Tapping an existing
// pill toggles your reaction (off if it's yours, on if it isn't yet).
// New reactions are added via ReactableWord — there's no "+" affordance here.
export function ReactionPills({
  roundId,
  reactions,
  currentUserId,
  targetSlot,
  align = 'left',
  onReact,
}: {
  roundId: string
  reactions: ReactionData[]
  currentUserId: string
  targetSlot: TargetSlot
  align?: Align
  onReact?: (emoji: string) => void
}) {
  const groups = useMemo(
    () => groupReactions(reactions, currentUserId, targetSlot),
    [reactions, currentUserId, targetSlot],
  )
  const toggle = useReactionToggle({
    roundId,
    currentUserId,
    targetSlot,
    onAdd: onReact,
  })

  if (groups.length === 0) return null

  const justify =
    align === 'right'
      ? 'flex-end'
      : align === 'center'
        ? 'center'
        : 'flex-start'

  return (
    <div
      style={{
        display: 'flex',
        gap: 4,
        flexWrap: 'wrap',
        justifyContent: justify,
      }}
    >
      {groups.map((g) => (
        <ReactionPill
          key={g.emoji}
          emoji={g.emoji}
          count={g.count}
          mine={!!g.mineId}
          onClick={() => toggle(g.emoji, g.mineId)}
        />
      ))}
    </div>
  )
}

function ReactionPill({
  emoji,
  count,
  mine,
  onClick,
}: {
  emoji: string
  count: number
  mine: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 3,
        padding: count > 1 ? '0 6px' : '0 5px',
        height: 22,
        borderRadius: 999,
        border: mine
          ? '1px solid rgba(241,197,203,0.45)'
          : '1px solid var(--line)',
        background: mine
          ? 'rgba(241,197,203,0.16)'
          : 'rgba(255,255,255,0.04)',
        cursor: 'pointer',
        fontSize: 12,
        lineHeight: 1,
        color: 'var(--text)',
      }}
    >
      <span style={{ fontSize: 13 }}>{emoji}</span>
      {count > 1 && (
        <span
          style={{
            fontSize: 10,
            fontWeight: 800,
            fontFamily: 'var(--mono)',
            color: mine ? 'var(--pink-300)' : 'var(--text-dim)',
          }}
        >
          {count}
        </span>
      )}
    </button>
  )
}

function ReactionPopover({
  align,
  onPick,
}: {
  align: Align
  onPick: (emoji: string) => void
}) {
  const left =
    align === 'right' ? 'auto' : align === 'center' ? '50%' : 0
  const right = align === 'right' ? 0 : 'auto'
  const transform = align === 'center' ? 'translateX(-50%)' : undefined

  return (
    <div
      onMouseDown={(e) => e.stopPropagation()}
      style={{
        position: 'absolute',
        top: 'calc(100% + 6px)',
        left,
        right,
        transform,
        zIndex: 50,
        background: 'var(--navy-800)',
        border: '1px solid var(--line)',
        borderRadius: 14,
        padding: 8,
        boxShadow: '0 18px 40px -10px rgba(0,0,0,0.6)',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 4,
        }}
      >
        {QUICK_EMOJIS.map((e) => (
          <button
            key={e}
            type="button"
            onClick={() => onPick(e)}
            style={{
              padding: '6px 10px',
              fontSize: 18,
              lineHeight: 1,
              background: 'transparent',
              border: '1px solid transparent',
              borderRadius: 10,
              cursor: 'pointer',
              color: 'var(--text)',
            }}
            onMouseEnter={(ev) => {
              ;(ev.currentTarget as HTMLButtonElement).style.background =
                'rgba(255,255,255,0.06)'
            }}
            onMouseLeave={(ev) => {
              ;(ev.currentTarget as HTMLButtonElement).style.background =
                'transparent'
            }}
          >
            {e}
          </button>
        ))}
      </div>
    </div>
  )
}
