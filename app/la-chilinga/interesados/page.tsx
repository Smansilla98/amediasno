import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { PanelInteresados } from '@/components/la-chilinga/panel-interesados'
import { listarContactos } from '@/lib/la-chilinga/contactos'
import { esAdmin } from '@/lib/la-chilinga/publicadas'

export const metadata: Metadata = { title: 'Interesados', robots: { index: false } }

const fecha = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'America/Argentina/Buenos_Aires' })

export default async function Page() {
  if (!(await esAdmin())) redirect('/sign-in')
  const contactos = (await listarContactos()).map((c) => ({ id: c.id, nombre: c.name, telefono: c.phone, email: c.email, contactado: c.contacted, fecha: fecha.format(c.createdAt), intereses: c.intereses.map(({ slug, titulo, foto, updatedAt }) => ({ slug, titulo, foto, v: updatedAt.getTime() })) }))
  return (
    <main id="contenido" className="chi-admin">
      <div className="chi-admin-cabeza"><h1>Interesados</h1></div>
      <p>Personas que dejaron sus datos para personalizar una prenda, y lo último que armaron. Sólo lo ves con la sesión iniciada.</p>
      <PanelInteresados contactos={contactos} />
    </main>
  )
}
