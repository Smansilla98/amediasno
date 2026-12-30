import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'A medias No · Ventas y stock',
  description: 'Sistema de pedidos, pagos, costos y márgenes para tu emprendimiento.',
  icons: { icon: '/amediasno-icono.png', apple: '/amediasno-icono-apple.png' },
}

export const viewport: Viewport = {
  // La interfaz es clara: sin esto el navegador oscurece controles nativos en modo oscuro.
  colorScheme: 'light',
  themeColor: '#ffffff',
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es">
      <body className="antialiased">
        {children}
      </body>
    </html>
  )
}
