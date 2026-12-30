import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Estudio } from '@/components/la-chilinga/estudio'
import { COLECCION, productoPorSlug } from '@/lib/la-chilinga/coleccion'

type Props = { params: Promise<{ slug: string }>; }

export const dynamicParams = false
export const generateStaticParams = () => COLECCION.map(({ slug }) => ({ slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const producto = productoPorSlug((await params).slug)
  if (!producto) return {}
  return { title: producto.nombre, description: producto.descripcion }
}

export default async function Page({ params }: Props) {
  const producto = productoPorSlug((await params).slug)
  if (!producto) notFound()
  return <main id="contenido"><Estudio key={producto.slug} slug={producto.slug} /></main>
}
