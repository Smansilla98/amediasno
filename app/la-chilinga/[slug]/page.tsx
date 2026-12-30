import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { Estudio } from '@/components/la-chilinga/estudio'
import { PrendaDibujada } from '@/components/la-chilinga/prenda-dibujada'
import { esAdmin, leerFichas } from '@/lib/la-chilinga/publicadas'
import { TALLER } from '@/lib/la-chilinga/taller'

type Props = { params: Promise<{ slug: string }> }

/** Una prenda oculta sólo existe para quien administra. */
const buscar = cache(async (slug: string) => {
  const [fichas, admin] = await Promise.all([leerFichas(), esAdmin()])
  const ficha = fichas.find((f) => f.slug === slug)
  return ficha && (ficha.visible || admin) ? { ficha, admin, visibles: fichas.filter((f) => f.visible && f.slug !== slug) } : null
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const datos = await buscar((await params).slug)
  return datos ? { title: datos.ficha.nombre, description: datos.ficha.descripcion || undefined } : {}
}

export default async function Page({ params }: Props) {
  const datos = await buscar((await params).slug)
  if (!datos) notFound()
  const { ficha, admin, visibles } = datos
  const hermanas = [...visibles.filter((p) => p.grupo === ficha.grupo), ...visibles.filter((p) => p.grupo !== ficha.grupo)].slice(0, 5).map(({ slug, nombre, version }) => ({ slug, nombre, version }))
  const Vista = ficha.variantes[0].diseno.dibujo ? PrendaDibujada : Estudio
  return (
    <main id="contenido">
      {admin && <div className="chi-barra-admin"><p>{ficha.visible ? 'La ven todos.' : 'Está oculta: sólo la ves vos.'}</p><Link className="chi-boton-claro" href={`/la-chilinga/editar/${ficha.slug}`}>Editar prenda</Link></div>}
      <Vista key={`${ficha.slug}-${ficha.version ?? ''}`} producto={ficha} hermanas={hermanas} taller={ficha.version ? undefined : TALLER[ficha.slug]} />
    </main>
  )
}
