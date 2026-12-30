import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { EditarPrenda } from '@/components/la-chilinga/editar-prenda'
import { fotoDe } from '@/lib/la-chilinga/coleccion'
import { camposDe, esAdmin, leerFichas } from '@/lib/la-chilinga/publicadas'

export const metadata: Metadata = { title: 'Editar prenda', robots: { index: false } }

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  if (!(await esAdmin())) redirect('/sign-in')
  const { slug } = await params, ficha = (await leerFichas()).find((f) => f.slug === slug)
  if (!ficha) notFound()
  return (
    <main id="contenido" className="chi-admin">
      <Link className="chi-enlace" href="/la-chilinga/editar">Volver a la lista</Link>
      <EditarPrenda slug={slug} campos={camposDe(ficha)} delEstudio={!!ficha.version} fotos={[fotoDe(ficha, 'frente'), fotoDe(ficha, 'espalda')]} />
    </main>
  )
}
