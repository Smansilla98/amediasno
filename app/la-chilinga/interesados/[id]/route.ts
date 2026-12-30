import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { showcaseInterests } from '@/lib/db/schema'
import { DEL_ESTUDIO } from '@/lib/la-chilinga/contactos'
import { esAdmin } from '@/lib/la-chilinga/publicadas'

/** Foto de lo que alguien armó en el estudio. Sólo para quien administra. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await esAdmin())) return new Response(null, { status: 404 })
  const [fila] = await db.select({ photo: showcaseInterests.photo }).from(showcaseInterests).where(and(eq(showcaseInterests.contactId, (await params).id), eq(showcaseInterests.slug, DEL_ESTUDIO)))
  if (!fila?.photo) return new Response(null, { status: 404 })
  return new Response(new Uint8Array(fila.photo), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' } })
}
