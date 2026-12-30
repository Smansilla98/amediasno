import { PRENDAS, type Arte, type Capa, type Diseno, type Parte } from './tipos'
import { PARTES } from './tipos'

/** Archivo de proyecto: el documento de diseño con versión, para poder migrarlo más adelante. */
const APP = 'la-chilinga-prenda'
export const aArchivo = (nombre: string, diseno: Diseno) => JSON.stringify({ app: APP, version: 1, nombre, diseno }, null, 1)

const HEX = /^#[0-9a-f]{6}$/i
const esHex = (valor: unknown): valor is string => typeof valor === 'string' && HEX.test(valor)
const numero = (valor: unknown, min: number, max: number, defecto: number) => (typeof valor === 'number' && Number.isFinite(valor) ? Math.min(max, Math.max(min, valor)) : defecto)
/** Solo imágenes propias del sitio o incrustadas en el archivo: abrir un proyecto ajeno no puede pedir nada afuera. */
const esImagen = (valor: unknown): valor is string => typeof valor === 'string' && (/^\/la-chilinga\/marca\/[a-z0-9-]+\.webp$/.test(valor) || /^data:image\/(png|jpeg|webp);base64,/.test(valor))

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
  if (valor?.tipo === 'imagen' && esImagen(valor.src)) return { ...base, tipo: 'imagen', src: valor.src, ...(esHex(valor.color) && { color: valor.color }) }
  if (valor?.tipo === 'texto' && typeof valor.texto === 'string') return { ...base, tipo: 'texto', texto: valor.texto.slice(0, 40), fuente: valor.fuente === 'bajada' || valor.fuente === 'piojos' ? valor.fuente : 'espalda', color: esHex(valor.color) ? valor.color : '#15110E' }
  return null
}

/** Lee un archivo de proyecto. Devuelve null si no es uno válido; lo que no reconoce, lo descarta. */
export function deArchivo(texto: string): { nombre: string; diseno: Diseno } | null {
  try {
    const datos = JSON.parse(texto)
    const d = datos?.diseno
    if (datos?.app !== APP || datos.version !== 1 || !Object.hasOwn(PRENDAS, d?.prenda) || !esHex(d?.colores?.cuerpo)) return null
    const colores = Object.fromEntries(Object.entries(d.colores).filter(([parte, color]) => Object.hasOwn(PARTES, parte) && esHex(color))) as { cuerpo: string } & Partial<Record<Parte, string>>
    return {
      nombre: String(datos.nombre ?? 'Diseño').slice(0, 60),
      diseno: {
        prenda: d.prenda, colores,
        capas: (Array.isArray(d.capas) ? d.capas : []).slice(0, 20).map(capa).filter((c: Capa | null): c is Capa => !!c),
        arte: (Array.isArray(d.arte) ? d.arte : []).slice(0, 60).map(pieza).filter((a: Arte | null): a is Arte => !!a),
        ...(d.trama && esHex(d.trama.color) && { trama: { color: d.trama.color, opacidad: numero(d.trama.opacidad, 0, 1, 0.15), paso: numero(d.trama.paso, 4, 40, 8), motivo: d.trama.motivo === 'chilingo' ? 'chilingo' as const : 'tambores' as const } }),
      },
    }
  } catch { return null }
}
