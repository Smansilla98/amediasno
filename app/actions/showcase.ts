'use server'

import { eq, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { showcaseItems } from '@/lib/db/schema'
import { COLECCION } from '@/lib/la-chilinga/coleccion'
import { datosDe, type CamposFicha } from '@/lib/la-chilinga/ficha'
import { run, UserError } from '@/lib/session'

const delCodigo = (slug: string) => COLECCION.some((p) => p.slug === slug)
const refrescar = () => revalidatePath('/la-chilinga', 'layout')
/** Las del código no tienen fila hasta que se las toca por primera vez. */
async function guardar(userId: string, slug: string, cambios: Partial<typeof showcaseItems.$inferInsert>) {
  const valores = { ...cambios, updatedAt: new Date() }
  if (delCodigo(slug)) await db.insert(showcaseItems).values({ slug, userId, ...valores }).onConflictDoUpdate({ target: showcaseItems.slug, set: valores })
  else if (!(await db.update(showcaseItems).set(valores).where(eq(showcaseItems.slug, slug)).returning({ slug: showcaseItems.slug })).length) throw new UserError('No encontré esa prenda.')
  refrescar()
}

export async function guardarFicha(slug: string, campos: CamposFicha) { return run((userId) => guardar(userId, slug, datosDe(campos))) }
export async function mostrarFicha(slug: string, visible: boolean) { return run((userId) => guardar(userId, slug, { visible: visible === true })) }

/** Muestra u oculta varias juntas: o cambian todas o ninguna. */
export async function mostrarFichas(slugs: string[], visible: boolean) {
  return run(async (userId) => {
    if (!Array.isArray(slugs) || !slugs.length || slugs.length > 1000 || new Set(slugs).size !== slugs.length) throw new UserError('No se pudo guardar. Recargá la página.')
    await db.transaction(async (tx) => {
      const propias = new Set((await tx.select({ slug: showcaseItems.slug }).from(showcaseItems)).map((f) => f.slug))
      const filas = slugs.filter((slug) => propias.has(slug) || delCodigo(slug)).map((slug) => ({ slug, userId, visible: visible === true }))
      if (filas.length) await tx.insert(showcaseItems).values(filas).onConflictDoUpdate({ target: showcaseItems.slug, set: { visible: sql`excluded.visible`, updatedAt: new Date() } })
    })
    refrescar()
  })
}

export async function ordenarFichas(slugs: string[]) {
  return run(async (userId) => {
    if (!Array.isArray(slugs) || slugs.length > 1000 || new Set(slugs).size !== slugs.length) throw new UserError('No se pudo guardar el orden. Recargá la página.')
    await db.transaction(async (tx) => {
      const propias = new Set((await tx.select({ slug: showcaseItems.slug }).from(showcaseItems)).map((f) => f.slug))
      const filas = slugs.map((slug, position) => ({ slug, userId, position })).filter((f) => propias.has(f.slug) || delCodigo(f.slug))
      if (filas.length) await tx.insert(showcaseItems).values(filas).onConflictDoUpdate({ target: showcaseItems.slug, set: { position: sql`excluded.position` } })
    })
    refrescar()
  })
}

/** Una publicada se borra con sus archivos; una del código vuelve a como venía. */
export async function borrarFicha(slug: string) {
  return run(async () => { await db.delete(showcaseItems).where(eq(showcaseItems.slug, slug)); refrescar() })
}
