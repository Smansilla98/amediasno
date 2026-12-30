import type { Metadata } from 'next'
import { EstudioPrendas } from '@/components/la-chilinga/estudio-prendas'
import { camposDe, esAdmin, leerFichas } from '@/lib/la-chilinga/publicadas'

export const metadata: Metadata = {
  title: 'Estudio de indumentaria',
  description: 'Armá cualquier prenda desde cero: calce, cuello, mangas, cierres, telas y estampas, por bloque, en 3D y con plano técnico en centímetros.',
}

export default async function Page({ searchParams }: { searchParams: Promise<{ prenda?: string | string[] }> }) {
  const { prenda } = await searchParams, admin = await esAdmin()
  const ficha = admin && prenda ? (await leerFichas()).find((f) => f.slug === prenda && f.version) : undefined
  return <main id="contenido" className="chi-principal-estudio"><h1 className="chi-oculto">Estudio de indumentaria</h1><EstudioPrendas key={ficha?.slug ?? ''} admin={admin} editada={ficha ? { slug: ficha.slug, campos: camposDe(ficha) } : null} /></main>
}
