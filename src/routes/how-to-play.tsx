import { createFileRoute, Link } from '@tanstack/react-router'
import { Halves, Word } from '../components/primitives'

export const Route = createFileRoute('/how-to-play')({ component: HowToPlay })

function HowToPlay() {
  return (
    <div className="stage">
      <div className="stage-content">
        <TopBar />

        <div className="scroll-y" style={{ marginTop: 8 }}>
          <Hero />

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
              marginTop: 26,
            }}
          >
            <Step
              index={1}
              tone="pink"
              tilt={-1.4}
              title="two minds."
              accent="one word."
              body={
                <>
                  you and a friend each pick a word{' '}
                  <em
                    style={{
                      fontFamily: 'var(--hand)',
                      fontStyle: 'normal',
                      color: 'var(--navy-900)',
                    }}
                  >
                    in private.
                  </em>{' '}
                  no peeking.
                </>
              }
              illustration={<TwoWords left="ocean" right="sand" hidden />}
            />

            <Step
              index={2}
              tone="lilac"
              tilt={1.2}
              title="find the word"
              accent="between."
              body={
                <>
                  once you both submit, the words flip over. now aim for one
                  that lives{' '}
                  <em
                    style={{
                      fontFamily: 'var(--hand)',
                      fontStyle: 'normal',
                      color: 'var(--navy-900)',
                    }}
                  >
                    in the middle.
                  </em>
                </>
              }
              illustration={<TwoWords left="ocean" right="sand" />}
            />

            <Step
              index={3}
              tone="cream"
              tilt={-0.8}
              title="match"
              accent="→ merged!"
              body={
                <>
                  keep going round by round. when you both write the{' '}
                  <em
                    style={{
                      fontFamily: 'var(--hand)',
                      fontStyle: 'normal',
                      color: 'var(--navy-900)',
                    }}
                  >
                    same word
                  </em>{' '}
                  — that's a merge.
                </>
              }
              illustration={<MergedWord word="beach" />}
            />
          </div>

          <div
            style={{
              marginTop: 28,
              padding: '14px 18px',
              fontSize: 13,
              fontWeight: 700,
              color: 'var(--text-dim)',
              textAlign: 'center',
              lineHeight: 1.55,
            }}
          >
            no timer, no streaks. play at your own pace — minutes, hours, days.
          </div>
        </div>

        <Link
          to="/"
          className="btn btn-primary btn-large"
          style={{
            width: '100%',
            marginTop: 8,
            textDecoration: 'none',
          }}
        >
          got it — let's play
        </Link>
      </div>
    </div>
  )
}

function TopBar() {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        marginBottom: 4,
      }}
    >
      <Link to="/" className="back-chip" aria-label="back to lobby">
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M13 5L6 12L13 19" />
          <path d="M6 12H20" />
        </svg>
        lobby
      </Link>
      <span
        className="eyebrow"
        style={{ color: 'var(--lilac-300)' }}
      >
        how to play
      </span>
    </div>
  )
}

function Hero() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: 8,
        padding: '14px 0 6px',
      }}
    >
      <Halves size={120} state="merged" />
      <h1
        className="display"
        style={{
          fontSize: 32,
          margin: '8px 0 0',
          color: 'var(--paper)',
          lineHeight: 1.05,
        }}
      >
        a word game you{' '}
        <span
          className="display-italic"
          style={{
            color: 'var(--pink-400)',
            fontSize: 40,
            display: 'inline-block',
            transform: 'rotate(-3deg)',
          }}
        >
          guess together.
        </span>
      </h1>
    </div>
  )
}

function Step({
  index,
  tone,
  tilt,
  title,
  accent,
  body,
  illustration,
}: {
  index: number
  tone: 'pink' | 'lilac' | 'cream'
  tilt: number
  title: string
  accent: string
  body: React.ReactNode
  illustration: React.ReactNode
}) {
  return (
    <div
      className={`sticker sticker-${tone}`}
      style={{
        padding: 20,
        transform: `rotate(${tilt}deg)`,
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          gap: 10,
        }}
      >
        <span
          style={{
            fontFamily: 'var(--mono)',
            fontWeight: 800,
            fontSize: 13,
            color: 'rgba(12,15,36,0.55)',
            letterSpacing: '0.04em',
          }}
        >
          0{index}
        </span>
        <h2
          className="display"
          style={{
            margin: 0,
            fontSize: 24,
            color: 'var(--navy-900)',
            lineHeight: 1.05,
          }}
        >
          {title}{' '}
          <span
            className="display-italic"
            style={{
              fontSize: 30,
              color: 'var(--navy-900)',
              display: 'inline-block',
              transform: 'rotate(-2deg)',
            }}
          >
            {accent}
          </span>
        </h2>
      </div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '6px 0 2px',
        }}
      >
        {illustration}
      </div>
      <p
        style={{
          margin: 0,
          fontSize: 14,
          fontWeight: 700,
          color: 'var(--navy-900)',
          lineHeight: 1.5,
        }}
      >
        {body}
      </p>
    </div>
  )
}

function TwoWords({
  left,
  right,
  hidden,
}: {
  left: string
  right: string
  hidden?: boolean
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'baseline',
        justifyContent: 'center',
        gap: 16,
      }}
    >
      {hidden ? (
        <HiddenSlip />
      ) : (
        <Word size={28} color="var(--navy-900)">
          {left}
        </Word>
      )}
      <span
        style={{
          color: 'var(--navy-900)',
          fontSize: 18,
          opacity: 0.4,
          fontWeight: 800,
        }}
      >
        ·
      </span>
      {hidden ? (
        <HiddenSlip />
      ) : (
        <Word size={28} color="var(--navy-900)">
          {right}
        </Word>
      )}
    </div>
  )
}

function HiddenSlip() {
  return (
    <span
      aria-hidden
      style={{
        display: 'inline-block',
        width: 64,
        height: 22,
        borderRadius: 6,
        background:
          'repeating-linear-gradient(45deg, rgba(12,15,36,0.55) 0 4px, rgba(12,15,36,0.25) 4px 8px)',
        verticalAlign: 'middle',
      }}
    />
  )
}

function MergedWord({ word }: { word: string }) {
  return (
    <span
      style={{
        position: 'relative',
        display: 'inline-block',
        padding: '2px 6px',
      }}
    >
      <Word size={36} color="var(--navy-900)">
        {word}
      </Word>
      <span
        aria-hidden
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: -2,
          height: 6,
          background: 'rgba(12,15,36,0.18)',
          borderRadius: 3,
          transform: 'rotate(-1deg)',
        }}
      />
    </span>
  )
}
