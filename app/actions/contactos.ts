'use server'

import { eq, sql } from 'drizzle-orm'
import { cookies, headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { showcaseContacts, showcaseInterests } from '@/lib/db/schema'
import { DEL_ESTUDIO, GALLETA, leerContacto } from '@/lib/la-chilinga/contactos'
import { deArchivo } from '@/lib/la-chilinga/proyecto'
import { leerFichas } from '@/lib/la-chilinga/publicadas'
import { run, UserError, type Result } from '@/lib/session'
import { whatsappNumber } from '@/lib/whatsapp'

const limpio = (v: unknown, max: number) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max)

// Freno simple para que nadie llene la lista con un programa. Vive en memoria: alcanza con una sola instancia.
const intentos = new Map<string, number[]>()
function frenar(ip: string) {
  const ahora = Date.now(), previos = (intentos.get(ip) ?? []).filter((t) => ahora - t < 3_600_000)
  if (previos.length >= 15) return true
  if (intentos.size > 5000) intentos.clear()
  intentos.set(ip, [...previos, ahora])
  return false
}

/** Pública: guarda los datos de quien quiere personalizar y lo recuerda en este navegador. */
export async function dejarDatos(datos: { nombre: string; telefono: string; email: string; web: string }): Promise<Result<void>> {
  try {
    const name = limpio(datos?.nombre, 80), phone = limpio(datos?.telefono, 40), email = limpio(datos?.email, 120)
    if (datos?.web) return { ok: false, error: 'No se pudo guardar. Probá de nuevo.' } // campo trampa: una persona no lo ve
    if (name.length < 2) return { ok: false, error: 'Escribí tu nombre.' }
    if (!whatsappNumber(phone)) return { ok: false, error: 'Revisá el WhatsApp: va con código de área, por ejemplo 11 2345 6789.' }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'Revisá el mail, o dejalo vacío.' }
    const h = await headers()
    if (frenar(h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',').pop()?.trim() ?? '')) return { ok: false, error: 'Hubo muchos intentos desde tu conexión. Probá más tarde o escribinos por WhatsApp.' }
    const id = crypto.randomUUID()
    await db.insert(showcaseContacts).values({ id, name, phone, email: email || null })
    ;(await cookies()).set(GALLETA, id, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/la-chilinga', maxAge: 180 * 86400 })
    return { ok: true, data: undefined }
  } catch (error) { console.error(error); return { ok: false, error: 'No se pudo guardar. Probá de nuevo en un momento.' } }
}

/** Pública: anota qué está armando. Sólo escribe sobre el contacto de este navegador. */
export async function anotarInteres(form: FormData): Promise<void> {
  try {
    const contacto = await leerContacto()
    if (!contacto) return
    const slug = String(form.get('slug') ?? ''), crudo = form.get('diseno'), foto = form.get('foto')
    let fila: { title: string; design?: typeof showcaseInterests.$inferInsert['design']; photo?: Buffer }
    if (slug === DEL_ESTUDIO) {
      if (!(foto instanceof File) || foto.size > 900_000) return
      const photo = Buffer.from(await foto.arrayBuffer())
      if (photo.length < 100 || photo[0] !== 0xff || photo[1] !== 0xd8 || photo[2] !== 0xff) return // sólo JPG
      fila = { title: limpio(form.get('titulo'), 80) || 'Prenda del estudio', photo }
    } else {
      const ficha = (await leerFichas()).find((f) => f.slug === slug && f.visible)
      const design = typeof crudo === 'string' && crudo.length < 900_000 ? deArchivo(crudo)?.diseno : undefined
      if (!ficha || !design) return
      fila = { title: ficha.nombre, design }
    }
    const cambio = { ...fila, updatedAt: new Date() }
    await db.insert(showcaseInterests).values({ contactId: contacto.id, slug, ...cambio }).onConflictDoUpdate({ target: [showcaseInterests.contactId, showcaseInterests.slug], set: cambio })
  } catch (error) { console.error('No se pudo anotar el interés', error) }
}

export async function marcarContacto(id: string, contacted: boolean) {
  return run(async () => { await db.update(showcaseContacts).set({ contacted: contacted === true }).where(eq(showcaseContacts.id, String(id))); revalidatePath('/la-chilinga/interesados') })
}
export async function borrarContacto(id: string) {
  return run(async () => {
    if (!(await db.delete(showcaseContacts).where(eq(showcaseContacts.id, String(id))).returning({ id: sql`1` })).length) throw new UserError('Ese contacto ya no está. Recargá la página.')
    revalidatePath('/la-chilinga/interesados')
  })
}
