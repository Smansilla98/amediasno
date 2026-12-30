import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import Image from 'next/image'
import Link from 'next/link'
import { Escudo } from '@/components/la-chilinga/escudo'
import { leerContacto } from '@/lib/la-chilinga/contactos'
import { PALETA } from '@/lib/la-chilinga/paleta'
import { esAdmin } from '@/lib/la-chilinga/publicadas'
import { SITIO, tarjeta } from '@/lib/la-chilinga/compartir'
import './la-chilinga.css'

const archivo = localFont({ src: '../../public/la-chilinga/fuentes/archivo.woff2', weight: '400 800', variable: '--letra', declarations: [{ prop: 'font-stretch', value: '62% 125%' }], display: 'swap' })

export const metadata: Metadata = {
  metadataBase: new URL(SITIO),
  title: { default: 'La Chilinga por A Medias No', template: '%s · La Chilinga' },
  description: 'La colección de La Chilinga, Escuela Popular del Tambor, hecha por A Medias No, en 3D: mirala de todos lados, cambiale los colores y ponele tu nombre y tu número.',
  ...tarjeta(),
}
export const viewport: Viewport = { themeColor: PALETA.celeste, colorScheme: 'light' }

/** Marca de agua sobre las prendas, con el nombre de quien mira si lo dejó: una captura dice de quién es. */
function sello(nombre?: string) {
  const texto = ['A Medias No', nombre].filter(Boolean).join(', ').replace(/[<>&"']/g, '').slice(0, 60)
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='340' height='200'><g transform='rotate(-24 170 100)' font-family='sans-serif' font-size='17' font-weight='700' text-anchor='middle'><text x='171' y='101' fill='#fff' fill-opacity='.3'>${texto}</text><text x='170' y='100' fill='#15110e' fill-opacity='.17'>${texto}</text></g></svg>`
  return { '--sello': `url("data:image/svg+xml,${encodeURIComponent(svg)}")` } as React.CSSProperties
}

/** Sección pública. Lee la base sólo para la colección publicada, y la sesión para ofrecerle el panel a quien administra. */
export default async function Layout({ children }: { children: React.ReactNode }) {
  const admin = await esAdmin(), contacto = admin ? null : await leerContacto()
  return (
    <div className={`${archivo.variable} chi`} style={admin ? undefined : sello(contacto?.nombre)}>
      {!admin && <Escudo />}
      <a href="#contenido" className="chi-saltar">Ir al contenido</a>
      <header className="chi-cabecera">
        <Link href="/la-chilinga" aria-label="A Medias No para La Chilinga, inicio" className="chi-firma"><Image src="/la-chilinga/marca/a-medias-no-hueso.webp" alt="A Medias No" width={88} height={88} priority /><span aria-hidden="true">para</span><Image src="/la-chilinga/marca/logotipo-hueso.webp" alt="La Chilinga" width={148} height={36} className="chi-logo" priority /></Link>
        <nav aria-label="Principal">
          <Link href="/la-chilinga#coleccion">Colección</Link>
          <Link href="/la-chilinga#precios">Precios</Link>
          <Link href="/la-chilinga/estudio">Estudio</Link>
          {admin && <><Link href="/la-chilinga/interesados">Interesados</Link><Link href="/la-chilinga/editar">Administrar</Link></>}
        </nav>
      </header>
      {children}
    </div>
  )
}
