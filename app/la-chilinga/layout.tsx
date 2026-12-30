import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import Image from 'next/image'
import Link from 'next/link'
import { PALETA } from '@/lib/la-chilinga/paleta'
import { esAdmin } from '@/lib/la-chilinga/publicadas'
import './la-chilinga.css'

const archivo = localFont({ src: '../../public/la-chilinga/fuentes/archivo.woff2', weight: '400 800', variable: '--letra', declarations: [{ prop: 'font-stretch', value: '62% 125%' }], display: 'swap' })

export const metadata: Metadata = {
  title: { default: 'La Chilinga por A Medias No', template: '%s · La Chilinga' },
  description: 'La colección de La Chilinga, Escuela Popular del Tambor, hecha por A Medias No, en 3D: mirala de todos lados, cambiale los colores y ponele tu nombre y tu número.',
  icons: { icon: '/la-chilinga/marca/sello-tricolor.webp' },
}
export const viewport: Viewport = { themeColor: PALETA.celeste, colorScheme: 'light' }

/** Sección pública. Lee la base sólo para la colección publicada, y la sesión para ofrecerle el panel a quien administra. */
export default async function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${archivo.variable} chi`}>
      <a href="#contenido" className="chi-saltar">Ir al contenido</a>
      <header className="chi-cabecera">
        <Link href="/la-chilinga" aria-label="A Medias No para La Chilinga, inicio" className="chi-firma"><Image src="/la-chilinga/marca/a-medias-no-hueso.webp" alt="A Medias No" width={88} height={88} priority /><span aria-hidden="true">para</span><Image src="/la-chilinga/marca/logotipo-hueso.webp" alt="La Chilinga" width={148} height={36} className="chi-logo" priority /></Link>
        <nav aria-label="Principal">
          <Link href="/la-chilinga#coleccion">Colección</Link>
          <Link href="/la-chilinga#precios">Precios</Link>
          <Link href="/la-chilinga/estudio">Estudio</Link>
          {(await esAdmin()) && <Link href="/la-chilinga/editar">Administrar</Link>}
        </nav>
      </header>
      {children}
    </div>
  )
}
