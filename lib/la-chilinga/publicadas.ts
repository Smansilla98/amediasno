import 'server-only'
import { connection } from 'next/server'
import { db } from '@/lib/db'
import { showcaseItems } from '@/lib/db/schema'
import { getSessionUser } from '@/lib/session'
import { COLECCION, GRUPOS, grupoDe, type Producto } from './coleccion'
import type { CamposFicha } from './ficha'
import { disenoDelEstudio, type DelEstudio } from './proyecto'
import { PRENDAS, type Diseno, type PrendaId } from './tipos'
import { LINEAS, TABLA_DE, TALLES, type ClaveTabla } from './venta'

/** Lo que se guarda de una prenda del estudio. Las imágenes van por nombre: la dirección se arma al leer. */
export type DisenoPublicado = { tipo: string; color: string; modelo: 'molde' | 'silueta'; material?: unknown; dibujo: unknown; molde: ({ prenda: PrendaId; colores: unknown } & Record<string, unknown>) | null }
export const IMAGENES = ['tres', 'frente', 'espalda', 'dib-frente', 'dib-espalda', 'est-cuerpo-frente', 'est-cuerpo-espalda', 'est-mangas-frente', 'est-mangas-espalda']
export const esTabla = (v: unknown): v is ClaveTabla => typeof v === 'string' && Object.hasOwn(TALLES, v)
export const esGrupo = (v: unknown): v is string => GRUPOS.some((g) => g.nombre === v)
export const esPrenda = (v: unknown): v is PrendaId => typeof v === 'string' && Object.hasOwn(PRENDAS, v)

type Fila = typeof showcaseItems.$inferSelect
export type Ficha = Producto & { visible: boolean }

function disenoDe({ slug, version, design }: Fila): Diseno | null {
  if (!design) return null
  const ruta = (v: unknown) => (typeof v === 'string' && IMAGENES.includes(v) ? `/la-chilinga/publicadas/${slug}/${v}?v=${version}` : undefined)
  return disenoDelEstudio(design as DelEstudio, design.modelo, ruta)
}

/** Las del código arrancan ocultas: se ven recién cuando se muestran desde el panel. */
const deCodigo = (p: Producto): Ficha => {
  const linea = LINEAS.find((l) => l.slug === p.slug)
  return { ...p, precio: linea?.precio, nota: linea?.nota, tabla: TABLA_DE[p.prenda], grupo: grupoDe(p), visible: false }
}
/** Una prenda con lo que se cambió en el panel encima de lo que trae. */
function conCambios(p: Ficha, f: Fila): Ficha {
  return {
    ...p, visible: f.visible, nombre: f.name ?? p.nombre, descripcion: f.description ?? p.descripcion, tela: f.fabric ?? p.tela, tecnica: f.technique ?? p.tecnica, hecha: f.made ?? p.hecha,
    precio: f.price ?? p.precio, nota: f.priceNote ?? p.nota, tabla: f.sizeTable === null ? p.tabla : esTabla(f.sizeTable) ? f.sizeTable : undefined, grupo: f.groupName ?? p.grupo,
  }
}
function deFila(f: Fila): Ficha | null {
  const diseno = disenoDe(f)
  if (!diseno || !f.design) return null
  return conCambios({ slug: f.slug, version: f.version, tipo: f.design.tipo, prenda: diseno.prenda, epoca: '', nombre: f.slug, descripcion: '', tela: '', tecnica: '', variantes: [{ nombre: 'Original', diseno }], visible: true }, f)
}

/** Todas las prendas, en el orden del panel. Si la base no responde, quedan las del código, que sin su fila están ocultas. */
export async function leerFichas(): Promise<Ficha[]> {
  await connection()
  let filas: Fila[] = []
  try { filas = await db.select().from(showcaseItems) } catch (error) { console.error('No se pudo leer la colección publicada', error) }
  const cambios = new Map(filas.map((f) => [f.slug, f]))
  const nuevas = filas.filter((f) => f.design).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).map(deFila).filter((f) => f !== null)
  const todas = [...nuevas, ...COLECCION.map((p) => { const f = cambios.get(p.slug); return f && !f.design ? conCambios(deCodigo(p), f) : deCodigo(p) })]
  const lugar = (p: Ficha) => cambios.get(p.slug)?.position ?? null
  // Las que nunca se ordenaron van primero si son nuevas: lo recién publicado se ve.
  return todas.map((p, i) => ({ p, i, l: lugar(p) ?? (p.version ? -1 : i) })).sort((a, b) => a.l - b.l || a.i - b.i).map(({ p }) => p)
}
export const publicas = (fichas: Ficha[]) => fichas.filter((f) => f.visible)
export const camposDe = (f: Ficha): CamposFicha => ({ nombre: f.nombre, descripcion: f.descripcion, precio: f.precio || null, nota: f.nota ?? '', tabla: f.tabla ?? '', grupo: grupoDe(f), tela: f.tela, tecnica: f.tecnica, hecha: !!f.hecha, visible: f.visible })

/** Quien tiene cuenta en el panel administra la colección. Sin sesión, o con la base caída, es una visita. */
export async function esAdmin() { await connection(); try { return !!(await getSessionUser()) } catch { return false } }
