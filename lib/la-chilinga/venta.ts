import type { PrendaId } from './tipos'
import { whatsappUrl } from '@/lib/whatsapp'

/** Precios, talles y contacto de A Medias No, tal como salen en sus placas. Para actualizarlos alcanza con editar este archivo. */
export const CONTACTO = { telefono: '11 2603-8245', instagram: 'amediasno87' }

export type Tabla = { columnas: string[]; filas: [talle: string, ...valores: string[]][]; nota: string }
const escala = (talles: string[], ...medidas: [inicio: number, paso: number][]) => talles.map((talle, i): [string, ...string[]] => [talle, ...medidas.map(([inicio, paso]) => String(inicio + paso * i))])
const OCHO = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL'], CINCO = ['S', 'M', 'L', 'XL', '2XL']
const PLANA = 'En centímetros, con la prenda apoyada.'

export const TALLES = {
  camiseta: { columnas: ['Largo', 'Ancho'], filas: escala(OCHO, [68, 2], [44, 4]), nota: PLANA },
  campera: { columnas: ['Largo', 'Ancho', 'Manga'], filas: escala(OCHO, [69, 2], [59, 2], [54, 2]), nota: PLANA },
  top: { columnas: ['Ancho', 'Largo'], filas: escala(CINCO, [46, 2], [40, 2]), nota: `${PLANA} El largo va del escote al ruedo, por el centro.` },
  numerico: { columnas: ['Equivale a'], filas: [['S', '34 y 36'], ['M', '38 y 40'], ['L', '42 y 44'], ['XL', '46 y 48'], ['2XL', '50 y 52']], nota: 'Según el talle numérico que usás.' },
} satisfies Record<string, Tabla>
export type ClaveTabla = keyof typeof TALLES

export type Linea = { nombre: string; precio?: number; nota?: string; tabla?: keyof typeof TALLES; slug?: string }
/** Lo que se vende hoy. Sin `precio`, se consulta. */
export const LINEAS: Linea[] = [
  { nombre: 'Camiseta', precio: 30000, tabla: 'camiseta', slug: 'camiseta-zigzag' },
  { nombre: 'Top', precio: 25000, tabla: 'top', slug: 'top-zigzag' },
  { nombre: 'Campera', precio: 80000, tabla: 'campera', slug: 'impermeable-30' },
  { nombre: 'Buzo de algodón', precio: 60000, nota: 'En preventa', slug: 'canguro-tambores' },
  { nombre: 'Pantalón', precio: 60000, tabla: 'numerico', slug: 'pantalon-tacos' },
  { nombre: 'Short largo', precio: 50000, slug: 'short-curvas' },
  { nombre: 'Short corto', precio: 45000 },
  { nombre: 'Calza', precio: 26000, tabla: 'numerico' },
  { nombre: 'Biker', precio: 24000, tabla: 'numerico' },
]

/** Tabla de cada prenda del 3D. El buzo y el short todavía no tienen. */
export const TABLA_DE: Partial<Record<PrendaId, keyof typeof TALLES>> = { camiseta: 'camiseta', impermeable: 'campera', top: 'top', recto: 'numerico' }
/** Prendas cuyo modelo 3D y molde pintado respetan las medidas del talle M. */
export const EN_TALLE_M: PrendaId[] = ['camiseta', 'impermeable', 'top']

export const pesos = (n: number) => `$ ${n.toLocaleString('es-AR')}`
export const pedir = (que: string) => whatsappUrl(CONTACTO.telefono, `Hola, A Medias No. ${que}`)!
