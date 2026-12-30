import type { Metadata } from 'next'
import { EstudioPrendas } from '@/components/la-chilinga/estudio-prendas'
import { FormularioDatos } from '@/components/la-chilinga/pedir-datos'
import { leerContacto } from '@/lib/la-chilinga/contactos'
import { camposDe, esAdmin, leerFichas } from '@/lib/la-chilinga/publicadas'

export const metadata: Metadata = {
  title: 'Estudio de indumentaria',
  description: 'Armá cualquier prenda desde cero: calce, cuello, mangas, cierres, telas y estampas, por bloque, en 3D y con plano técnico en centímetros.',
}

export default async function Page({ searchParams }: { searchParams: Promise<{ prenda?: string | string[] }> }) {
  const { prenda } = await searchParams, admin = await esAdmin()
  if (!admin && !(await leerContacto())) return (
    <main id="contenido" className="chi-entrada">
      <div><h1>Armá tu prenda</h1><p>Elegí corte, telas, colores y estampas, y mirala en 3D. Antes de empezar, dejanos tus datos: así te escribimos para hacértela.</p></div>
      <FormularioDatos boton="Entrar al estudio" />
    </main>
  )
  const ficha = admin && prenda ? (await leerFichas()).find((f) => f.slug === prenda && f.version) : undefined
  return <main id="contenido" className="chi-principal-estudio"><h1 className="chi-oculto">Estudio de indumentaria</h1><EstudioPrendas key={ficha?.slug ?? ''} admin={admin} editada={ficha ? { slug: ficha.slug, campos: camposDe(ficha) } : null} /></main>
}
