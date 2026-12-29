import type { ReactNode } from 'react'
export const viewport = {themeColor:'#fbfcfd',colorScheme:'light'}
export const metadata = {title: 'WorldMirror',manifest:'/manifest.webmanifest',icons:{apple:'/pwa/apple.png'}}
export default function Layout({children}: {children: ReactNode}) {
  return <html lang="en"><head>
      <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="anonymous"/>
      <link rel="modulepreload" href="/core/engine.js"/>
      <link rel="modulepreload" href="/core/identity.js"/>
      <link rel="stylesheet" href="/core/base.css"/>
    </head>
    <body>{children}</body></html>
}
