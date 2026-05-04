import { HeadContent, Link, Scripts, createRootRoute } from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'

import { Halves, PageBackdrop } from '../components/primitives'
import { SignInGate } from '../features/auth/SignInGate'
import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      {
        name: 'viewport',
        content:
          'width=device-width, initial-scale=1, viewport-fit=cover',
      },
      { title: 'Mind Merge — a word game you guess together with a friend' },
      {
        name: 'description',
        content:
          'you and a friend each pick a word in private. flip them, then drift toward the middle round by round — until you both write the same word.',
      },
      { name: 'theme-color', content: '#141833' },
      { name: 'apple-mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-title', content: 'Mind Merge' },
      {
        name: 'apple-mobile-web-app-status-bar-style',
        content: 'black-translucent',
      },
      { name: 'mobile-web-app-capable', content: 'yes' },
      {
        property: 'og:title',
        content: 'Mind Merge — a word game you guess together with a friend',
      },
      {
        property: 'og:description',
        content:
          'you and a friend each pick a word in private. flip them, then drift toward the middle round by round — until you both write the same word.',
      },
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: 'Mind Merge' },
      { property: 'og:url', content: 'https://mind-merge.com' },
      { property: 'og:image', content: 'https://mind-merge.com/og-image.png' },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      {
        property: 'og:image:alt',
        content:
          'Mind Merge — two halves of a brain merging in a starry night sky',
      },
      { name: 'twitter:card', content: 'summary_large_image' },
      {
        name: 'twitter:title',
        content: 'Mind Merge — a word game you guess together with a friend',
      },
      {
        name: 'twitter:description',
        content:
          'you and a friend each pick a word in private. flip them, then drift toward the middle round by round — until you both write the same word.',
      },
      { name: 'twitter:image', content: 'https://mind-merge.com/og-image.png' },
      {
        name: 'twitter:image:alt',
        content:
          'Mind Merge — two halves of a brain merging in a starry night sky',
      },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'manifest', href: '/manifest.json' },
      { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
      { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32.png' },
      { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16.png' },
      { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
    ],
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFound,
})

function NotFound() {
  return (
    <div className="stage">
      <div
        className="stage-content"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: 22,
        }}
      >
        <Halves size={140} state="apart" />
        <div>
          <span className="eyebrow" style={{ color: 'var(--lilac-300)' }}>
            error 404
          </span>
          <h1
            className="display"
            style={{
              fontSize: 36,
              margin: '8px 0 0',
              color: 'var(--paper)',
              lineHeight: 1.05,
            }}
          >
            no word{' '}
            <span
              className="display-italic"
              style={{
                color: 'var(--pink-400)',
                fontSize: 44,
                display: 'inline-block',
                transform: 'rotate(-3deg)',
              }}
            >
              between.
            </span>
          </h1>
          <p
            style={{
              margin: '14px 0 0',
              fontSize: 14,
              fontWeight: 700,
              color: 'var(--text-dim)',
              lineHeight: 1.5,
            }}
          >
            this page doesn't exist — but the lobby still does.
          </p>
        </div>
        <Link
          to="/"
          className="btn btn-primary btn-large"
          style={{ width: '100%', textDecoration: 'none' }}
        >
          back to lobby
        </Link>
      </div>
    </div>
  )
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <PageBackdrop />
        <div className="wordmark" aria-hidden>
          <span className="mark">✦ mind merge ✦</span>
          <span className="tagline">two minds. one word!</span>
        </div>
        <SignInGate>{children}</SignInGate>
        <TanStackDevtools
          config={{
            position: 'bottom-right',
          }}
          plugins={[
            {
              name: 'Tanstack Router',
              render: <TanStackRouterDevtoolsPanel />,
            },
          ]}
        />
        <Scripts />
      </body>
    </html>
  )
}
