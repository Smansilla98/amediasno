import 'server-only'
import { and, desc, eq, sql } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { db } from '@/lib/db'
import { showcaseContacts, showcaseInterests } from '@/lib/db/schema'

export const GALLETA = 'chi_contacto'
/** Lo que se armó en el estudio se guarda con este nombre: no es una prenda de la colección. */
export const DEL_ESTUDIO = 'estudio'

/** Quién está personalizando, si ya dejó sus datos en este navegador. */
export async function leerContacto() {
  const id = (await cookies()).get(GALLETA)?.value
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) return null
  try { return (await db.select({ id: showcaseContacts.id, nombre: showcaseContacts.name }).from(showcaseContacts).where(eq(showcaseContacts.id, id)))[0] ?? null } catch (error) { console.error('No se pudo leer el contacto', error); return null }
}

export async function listarContactos() {
  const contactos = await db.select().from(showcaseContacts).orderBy(desc(showcaseContacts.createdAt)).limit(500)
  const intereses = await db.select({ contactId: showcaseInterests.contactId, slug: showcaseInterests.slug, titulo: showcaseInterests.title, foto: sql<boolean>`${showcaseInterests.photo} is not null`, updatedAt: showcaseInterests.updatedAt }).from(showcaseInterests).orderBy(desc(showcaseInterests.updatedAt))
  return contactos.map((c) => ({ ...c, intereses: intereses.filter((i) => i.contactId === c.id) }))
}
/** El diseño que alguien armó sobre una prenda de la colección. */
export async function leerInteres(contactId: string, slug: string) {
  const [fila] = await db.select({ nombre: showcaseContacts.name, design: showcaseInterests.design }).from(showcaseInterests).innerJoin(showcaseContacts, eq(showcaseContacts.id, showcaseInterests.contactId)).where(and(eq(showcaseInterests.contactId, contactId), eq(showcaseInterests.slug, slug)))
  return fila?.design ? { nombre: fila.nombre, diseno: fila.design } : null
}
