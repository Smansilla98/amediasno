import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { PanelPrendas } from '@/components/la-chilinga/panel-prendas'
import { fotoDe } from '@/lib/la-chilinga/coleccion'
import { esAdmin, leerFichas } from '@/lib/la-chilinga/publicadas'

export const metadata: Metadata = { title: 'Administrar prendas', robots: { index: false } }

export default async function Page() {
  if (!(await esAdmin())) redirect('/sign-in')
  const prendas = (await leerFichas()).map((f) => ({ slug: f.slug, nombre: f.nombre, precio: f.precio || null, foto: fotoDe(f, 'tres'), visible: f.visible, hecha: !!f.hecha, delEstudio: !!f.version }))
  return (
    <main id="contenido" className="chi-admin">
      <div className="chi-admin-cabeza"><h1>Prendas</h1><Link className="chi-boton" href="/la-chilinga/estudio">Crear una prenda</Link></div>
      <p>El orden de esta lista es el de la colección. Lo que cambies acá se ve enseguida en la página.</p>
      <PanelPrendas prendas={prendas} />
    </main>
  )
}
