import { and, eq } from 'drizzle-orm'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { PanelPrendas } from '@/components/la-chilinga/panel-prendas'
import { db } from '@/lib/db'
import { products } from '@/lib/db/schema'
import { fotoDe } from '@/lib/la-chilinga/coleccion'
import { enElCatalogo } from '@/lib/la-chilinga/cruce'
import { leerFichas } from '@/lib/la-chilinga/publicadas'
import { getSessionUser } from '@/lib/session'

export const metadata: Metadata = { title: 'Administrar prendas', robots: { index: false } }

export default async function Page() {
  const usuario = await getSessionUser()
  if (!usuario) redirect('/sign-in')
  const [fichas, enVenta] = await Promise.all([leerFichas(), db.select({ name: products.name }).from(products).where(and(eq(products.userId, usuario.id), eq(products.active, true)))])
  const productos = enVenta.map((p) => p.name)
  const prendas = fichas.map((f) => ({ slug: f.slug, nombre: f.nombre, precio: f.precio || null, foto: fotoDe(f, 'tres'), visible: f.visible, hecha: !!f.hecha, delEstudio: !!f.version, producto: enElCatalogo(f.nombre, productos) }))
  return (
    <main id="contenido" className="chi-admin">
      <div className="chi-admin-cabeza"><h1>Prendas</h1><Link className="chi-boton" href="/la-chilinga/estudio">Crear una prenda</Link></div>
      <p>El orden de esta lista es el de la colección. Lo que cambies acá se ve enseguida en la página.</p>
      <PanelPrendas prendas={prendas} />
    </main>
  )
}
