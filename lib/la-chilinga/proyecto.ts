import { esTela } from './telas'
import { PRENDAS, type Arte, type Capa, type Dibujo, type Diseno, type Estampa, type Marco, type Panel, type Parte, type Punto, type TelaElegida } from './tipos'
import { PARTES } from './tipos'

/** Archivo de proyecto: el documento de diseño con versión, para poder migrarlo más adelante. */
const APP = 'la-chilinga-prenda'
export const aArchivo = (nombre: string, diseno: Diseno) => JSON.stringify({ app: APP, version: 1, nombre, diseno }, null, 1)

const HEX = /^#[0-9a-f]{6}$/i
const esHex = (valor: unknown): valor is string => typeof valor === 'string' && HEX.test(valor)
const numero = (valor: unknown, min: number, max: number, defecto: number) => (typeof valor === 'number' && Number.isFinite(valor) ? Math.min(max, Math.max(min, valor)) : defecto)
/** Solo imágenes propias del sitio o incrustadas en el archivo: abrir un proyecto ajeno no puede pedir nada afuera. */
const esImagen = (valor: unknown): valor is string => typeof valor === 'string' && (/^\/la-chilinga\/marca\/[a-z0-9-]+\.webp$/.test(valor) || /^data:image\/(png|jpeg|webp);base64,/.test(valor))

/** Imágenes de una prenda publicada: las guarda este sitio. */
const PUBLICADA = /^\/la-chilinga\/publicadas\/[a-z0-9-]{1,80}\/[a-z-]{1,40}\?v=[a-z0-9]{1,20}$/
type Fuente2D = (valor: unknown) => string | undefined
const deSitio: Fuente2D = (valor) => (typeof valor === 'string' && PUBLICADA.test(valor) ? valor : undefined)
const objeto = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>
const marco = (v: Record<string, unknown>): Marco => ({ x: numero(v.x, -400, 400, 0), y: numero(v.y, -400, 400, 0), w: numero(v.w, 1, 800, 100), h: numero(v.h, 1, 800, 100) })
const punto = (v: unknown): Punto => (Array.isArray(v) ? [numero(v[0], -800, 800, 0), numero(v[1], -800, 800, 0)] : [0, 0])
const panel = (v: unknown, src: Fuente2D): Panel | undefined => { const p = objeto(v), frente = src(p.frente), espalda = src(p.espalda); return frente || espalda ? { ...marco(p), ...(frente && { frente }), ...(espalda && { espalda }) } : undefined }
export function limpiarEstampa(valor: unknown, src: Fuente2D = deSitio): Estampa | undefined {
  if (!valor || typeof valor !== 'object') return
  const v = objeto(valor), cuerpo = panel(v.cuerpo, src), mangas = panel(v.mangas, src), eje = objeto(v.mangas).eje
  const [a, b] = Array.isArray(eje) ? eje.map(punto) : []
  return { ancho: numero(v.ancho, 5, 200, 26), largo: numero(v.largo, 5, 250, 72), ...(cuerpo && { cuerpo }), ...(mangas && a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) > 1 && { mangas: { ...mangas, eje: [a, b] as [Punto, Punto] } }) }
}
export function limpiarDibujo(valor: unknown, src: Fuente2D = deSitio): Dibujo | undefined {
  const v = objeto(valor), frente = src(v.frente), espalda = src(v.espalda)
  if (!frente || !espalda) return
  return { ...marco(v), frente, espalda, abre: (Array.isArray(v.abre) ? v.abre : []).slice(0, 20).map((b) => (Array.isArray(b) ? b.slice(0, 20).map(punto) : [])).filter((b) => b.length > 2), grosor: numero(v.grosor, 0.05, 3, 1), brillo: numero(v.brillo, 0, 1, 0), interior: esHex(v.interior) ? v.interior : '#d9d6d0', ...(v.liso === true && { liso: true }) }
}
export function limpiarTela(valor: unknown): TelaElegida | undefined {
  const v = objeto(valor)
  return esTela(v.id) ? { id: v.id, arrugas: numero(v.arrugas, 0, 2, 1), brillo: numero(v.brillo, 0, 2, 1), textura: numero(v.textura, 0, 2, 1) } : undefined
}
export const limpiarColores = (valor: unknown) => Object.fromEntries(Object.entries(objeto(valor)).filter(([parte, color]) => Object.hasOwn(PARTES, parte) && esHex(color))) as Partial<Record<Parte, string>>

/** Lo que llega del estudio 2D: medidas y nombres de imagen. Las direcciones de las imágenes las pone `src`. */
export type DelEstudio = { color: string; material?: unknown; dibujo: Record<string, unknown>; molde: Record<string, unknown> | null }
export function conNombres({ color, material, dibujo, molde }: DelEstudio): DelEstudio {
  const caras = (pref: string) => ({ frente: `${pref}-frente`, espalda: `${pref}-espalda` })
  return { color, material, dibujo: { ...objeto(dibujo), ...caras('dib') }, molde: molde && { ...molde, cuerpo: { ...objeto(molde.cuerpo), ...caras('est-cuerpo') }, ...(molde.mangas ? { mangas: { ...objeto(molde.mangas), ...caras('est-mangas') } } : {}) } }
}
export function disenoDelEstudio(d: DelEstudio, modelo: 'molde' | 'silueta', src: Fuente2D): Diseno | null {
  const color = esHex(d.color) ? d.color : '#f3f3f1', molde = d.molde, prenda = molde?.prenda, elegida = limpiarTela(d.material), tela = elegida && { tela: elegida }
  if (molde && modelo === 'molde' && typeof prenda === 'string' && Object.hasOwn(PRENDAS, prenda)) return { prenda: prenda as Diseno['prenda'], ...tela, colores: { cuerpo: color, ...limpiarColores(molde.colores) }, capas: [], arte: [], estampa: limpiarEstampa(molde, src) }
  const dibujo = limpiarDibujo(d.dibujo, src)
  return dibujo ? { prenda: 'camiseta', ...tela, colores: { cuerpo: color }, capas: [], arte: [], dibujo } : null
}

const CAPAS: Capa['tipo'][] = ['rayas', 'banda', 'diagonal', 'mitades', 'pecho', 'hombros', 'zigzag', 'cunas', 'bandasManga', 'cinta', 'ranglan', 'curvas', 'tacos']

function capa(valor: Record<string, unknown>): Capa | null {
  if (!CAPAS.includes(valor?.tipo as Capa['tipo'])) return null
  const limpia: Record<string, unknown> = { tipo: valor.tipo }
  for (const [clave, dato] of Object.entries(valor)) {
    if (clave === 'colores') limpia.colores = Array.isArray(dato) ? dato.filter(esHex).slice(0, 8) : []
    else if (['color', 'fondo', 'ribete'].includes(clave)) { if (esHex(dato)) limpia[clave] = dato }
    else if (['angulo', 'x', 'y', 'inclinacion', 'desde', 'hasta'].includes(clave)) limpia[clave] = numero(dato, -200, 200, 0)
    else if (['mangas', 'espejo', 'rayos'].includes(clave)) limpia[clave] = dato === true
    else if (clave === 'ancho') limpia.ancho = numero(dato, 0.5, 80, 5)
    else if (clave === 'solo' && (dato === 'frente' || dato === 'espalda')) limpia.solo = dato
    else if (clave === 'motivo') limpia.motivo = ['raices', 'ronda', 'lisa'].includes(dato as string) ? dato : 'lisa'
  }
  // Lo que cada capa necesita sí o sí para dibujarse.
  if (['rayas', 'banda', 'diagonal', 'pecho', 'zigzag', 'bandasManga', 'curvas', 'tacos'].includes(limpia.tipo as string) && !(limpia.colores as string[] | undefined)?.length) return null
  if (['mitades', 'hombros', 'cunas', 'cinta', 'ranglan'].includes(limpia.tipo as string) && !limpia.color) return null
  if (['rayas', 'banda', 'diagonal', 'pecho', 'zigzag', 'cinta', 'curvas', 'tacos'].includes(limpia.tipo as string)) limpia.ancho ??= 5
  for (const [tipo, claves] of [['diagonal', ['angulo']], ['pecho', ['y']], ['tacos', ['y']], ['hombros', ['y']], ['bandasManga', ['desde', 'hasta', 'inclinacion']]] as const) if (limpia.tipo === tipo) for (const clave of claves) limpia[clave] ??= 0
  if (limpia.tipo === 'cinta') limpia.motivo ??= 'lisa'
  return limpia as Capa
}

function pieza(valor: Record<string, unknown>, i: number): Arte | null {
  const base = { id: `p${i}`, cara: valor?.cara === 'espalda' ? 'espalda' as const : 'frente' as const, x: numero(valor?.x, -80, 80, 0), y: numero(valor?.y, -10, 120, 40), tam: numero(valor?.tam, 0.5, 60, 10), giro: numero(valor?.giro, -180, 180, 0) }
  if (valor?.tipo === 'imagen' && esImagen(valor.src)) return { ...base, tipo: 'imagen', src: valor.src, ...(esHex(valor.color) && { color: valor.color }), ...(valor.opacidad !== undefined && { opacidad: numero(valor.opacidad, 0, 1, 1) }) }
  if (valor?.tipo === 'texto' && typeof valor.texto === 'string') return { ...base, tipo: 'texto', texto: valor.texto.slice(0, 40), fuente: valor.fuente === 'bajada' || valor.fuente === 'piojos' ? valor.fuente : 'espalda', color: esHex(valor.color) ? valor.color : '#15110E' }
  return null
}

/** Lee un archivo de proyecto. Devuelve null si no es uno válido; lo que no reconoce, lo descarta. */
export function deArchivo(texto: string): { nombre: string; diseno: Diseno } | null {
  try {
    const datos = JSON.parse(texto)
    const d = datos?.diseno
    if (datos?.app !== APP || datos.version !== 1 || !Object.hasOwn(PRENDAS, d?.prenda) || !esHex(d?.colores?.cuerpo)) return null
    const colores = limpiarColores(d.colores) as Diseno['colores']
    const estampa = limpiarEstampa(d.estampa), tela = limpiarTela(d.tela)
    return {
      nombre: String(datos.nombre ?? 'Diseño').slice(0, 60),
      diseno: {
        prenda: d.prenda, colores, ...(tela && { tela }),
        capas: (Array.isArray(d.capas) ? d.capas : []).slice(0, 20).map(capa).filter((c: Capa | null): c is Capa => !!c),
        arte: (Array.isArray(d.arte) ? d.arte : []).slice(0, 60).map(pieza).filter((a: Arte | null): a is Arte => !!a),
        ...(estampa && { estampa }),
        ...(d.trama && esHex(d.trama.color) && { trama: { color: d.trama.color, opacidad: numero(d.trama.opacidad, 0, 1, 0.15), paso: numero(d.trama.paso, 4, 40, 8), motivo: d.trama.motivo === 'chilingo' ? 'chilingo' as const : 'tambores' as const } }),
      },
    }
  } catch { return null }
}
