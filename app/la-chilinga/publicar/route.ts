import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { showcaseFiles, showcaseItems } from '@/lib/db/schema'
import { COLECCION } from '@/lib/la-chilinga/coleccion'
import { datosDe } from '@/lib/la-chilinga/ficha'
import { IMAGENES, esPrenda, type DisenoPublicado } from '@/lib/la-chilinga/publicadas'
import { limpiarColores, limpiarDibujo, limpiarEstampa, limpiarTela } from '@/lib/la-chilinga/proyecto'
import { getSessionUser, UserError } from '@/lib/session'

const MAXIMO = 40_000_000
const PROPIAS = ['publicar', 'publicadas', 'editar', 'interesados', 'estudio', 'herramientas', 'modelos', 'marca', 'fuentes', 'fotos', 'draco']
const fallo = (error: string, status: number) => Response.json({ error }, { status })

/** Tipo real según los primeros bytes: el navegador no decide qué se guarda. Nada de SVG, que puede traer código. */
function tipoDe(b: Buffer) {
  if (b.length > 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'image/webp'
  if (b.length > 8 && b.readUInt32BE(0) === 0x89504e47) return 'image/png'
}
const slugDe = (nombre: string) => nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'prenda'

/** Deja sólo lo conocido y las imágenes que de verdad llegaron. */
function limpiar(crudo: Record<string, unknown>, hay: (nombre: string) => boolean): DisenoPublicado {
  const src = (pref: string) => (v: unknown) => (typeof v === 'string' && v.startsWith(pref) && hay(v) ? v : undefined)
  const dibujo = limpiarDibujo(crudo.dibujo, src('dib-'))
  if (!dibujo) throw new UserError('Faltan las imágenes de la prenda. Volvé a abrir el 3D desde el estudio.')
  const m = crudo.molde as Record<string, unknown> | null
  const molde = m && esPrenda(m.prenda) ? { prenda: m.prenda, colores: limpiarColores(m.colores), ...limpiarEstampa(m, src('est-')) } : null
  const color = typeof crudo.color === 'string' && /^#[0-9a-f]{6}$/i.test(crudo.color) ? crudo.color : '#f3f3f1'
  return { tipo: String(crudo.tipo ?? 'Prenda').slice(0, 60), color, modelo: molde && crudo.modelo === 'molde' ? 'molde' : 'silueta', material: limpiarTela(crudo.material), dibujo, molde }
}

export async function POST(request: Request) {
  // Sólo desde este sitio: la cookie de sesión sola no alcanza.
  const origen = request.headers.get('origin'), host = request.headers.get('x-forwarded-host')?.split(',')[0].trim() || request.headers.get('host')
  if (!origen || !URL.canParse(origen) || new URL(origen).host !== host) return fallo('Pedido no permitido.', 403)
  try {
    const usuario = await getSessionUser()
    if (!usuario) return fallo('Tu sesión venció. Ingresá al panel en otra pestaña y volvé a publicar.', 401)
    if (!(Number(request.headers.get('content-length')) <= MAXIMO)) return fallo('La prenda pesa demasiado. Usá imágenes más chicas en el diseño.', 413)
    const form = await request.formData()
    const archivos: { name: string; mime: string; data: Buffer }[] = []
    for (const name of IMAGENES) {
      const f = form.get(name)
      if (!(f instanceof File)) continue
      const data = Buffer.from(await f.arrayBuffer()), mime = tipoDe(data)
      if (!mime) return fallo('Una de las imágenes no es válida.', 400)
      archivos.push({ name, mime, data })
    }
    const proyecto = form.get('proyecto')
    if (proyecto instanceof File) archivos.push({ name: 'proyecto', mime: 'application/json', data: Buffer.from(await proyecto.arrayBuffer()) })
    const crudo = JSON.parse(String(form.get('datos')))
    const hay = (n: string) => archivos.some((a) => a.name === n)
    if (!['tres', 'frente', 'espalda'].every(hay)) return fallo('Faltan las fotos de la prenda. Esperá a que se vea el 3D y probá de nuevo.', 400)
    const design = limpiar(crudo.diseno ?? {}, hay), campos = datosDe(crudo.ficha ?? {})
    const valores = { ...campos, design, version: Date.now().toString(36), updatedAt: new Date() }

    const slug = await db.transaction(async (tx) => {
      let slug = String(crudo.slug ?? '')
      if (slug) {
        const [previa] = await tx.select({ design: showcaseItems.design }).from(showcaseItems).where(eq(showcaseItems.slug, slug)).for('update')
        if (!previa?.design) throw new UserError('Esa prenda ya no está publicada. Publicala como nueva.')
        await tx.update(showcaseItems).set(valores).where(eq(showcaseItems.slug, slug))
        await tx.delete(showcaseFiles).where(eq(showcaseFiles.slug, slug))
      } else {
        const base = slugDe(campos.name)
        for (let n = 1; ; n++) {
          slug = n === 1 ? base : `${base}-${n}`
          if (PROPIAS.includes(slug) || COLECCION.some((p) => p.slug === slug)) continue
          if ((await tx.insert(showcaseItems).values({ slug, userId: usuario.id, ...valores }).onConflictDoNothing().returning({ slug: showcaseItems.slug })).length) break
        }
      }
      await tx.insert(showcaseFiles).values(archivos.map((a) => ({ slug, ...a })))
      return slug
    })
    revalidatePath('/la-chilinga', 'layout')
    return Response.json({ slug })
  } catch (error) {
    if (error instanceof UserError) return fallo(error.message, 400)
    console.error(error)
    return fallo('No se pudo publicar. Probá de nuevo en un momento.', 500)
  }
}
