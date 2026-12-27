import type { ReactNode } from 'react'
export const metadata = {title: 'WorldMirror'}
export default function Layout({children}: {children: ReactNode}) {
  return <html lang="en"><head><link rel="stylesheet" href="/core/base.css" /></head>
    <body>{children}</body></html>
}
