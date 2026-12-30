import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { showcaseFiles, showcaseItems } from '@/lib/db/schema'
import { esAdmin } from '@/lib/la-chilinga/publicadas'

/** Imágenes de las prendas publicadas. El proyecto editable y lo que está oculto sólo se entregan con sesión. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string; archivo: string }> }) {
  const { slug, archivo } = await params
  const [fila] = await db.select({ mime: showcaseFiles.mime, data: showcaseFiles.data, visible: showcaseItems.visible }).from(showcaseFiles).innerJoin(showcaseItems, eq(showcaseItems.slug, showcaseFiles.slug)).where(and(eq(showcaseFiles.slug, slug), eq(showcaseFiles.name, archivo)))
  const privado = !fila?.visible || archivo === 'proyecto'
  if (!fila || (privado && !(await esAdmin()))) return new Response('No encontrado', { status: 404 })
  return new Response(new Uint8Array(fila.data), { headers: { 'Content-Type': fila.mime, 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox", 'Cache-Control': privado ? 'private, no-store' : 'public, max-age=31536000, immutable' } })
}
