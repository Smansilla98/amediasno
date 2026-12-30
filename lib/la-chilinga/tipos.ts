import type { TelaId } from './telas'

/** Documento de diseño de una prenda de La Chilinga. Es JSON puro: se puede guardar, compartir y migrar. Medidas en cm. */

export const PRENDAS = {
  camiseta: 'Camiseta',
  musculosa: 'Musculosa',
  top: 'Top corto',
  buzo: 'Buzo',
  hoodie: 'Buzo canguro',
  campera: 'Campera',
  impermeable: 'Impermeable',
  short: 'Short',
  pantalon: 'Pantalón con puño',
  recto: 'Pantalón recto',
} as const
export type PrendaId = keyof typeof PRENDAS

export type Punto = [number, number]
/** Molde plano que escribe `scripts/la-chilinga/prendas.py`: x a la derecha de quien mira, y hacia arriba. */
export type Molde = {
  x0: number; x1: number; y0: number; y1: number
  piezas: string[]
  /** Cambia con cada modelo: evita que un .glb viejo en caché se use con un molde nuevo. */
  version: string
  molde: {
    tipo: 'superior' | 'inferior'
    cuello_f: Punto[]; cuello_b: Punto[]; arriba: Punto[]; puno: Punto[]; abajo: Punto[]; sisa?: Punto[]
    elastico?: Partial<Record<'puno' | 'ruedo' | 'cintura', [number, number]>>
  }
}

/** Partes que se tiñen por separado. `cuerpo` es el color base; las demás, si faltan, lo heredan. */
export type Parte = 'cuerpo' | 'mangas' | 'cuello' | 'ribete' | 'capucha' | 'bolsillo' | 'cierre' | 'cordon'
export const PARTES: Record<Parte, string> = {
  cuerpo: 'Cuerpo', mangas: 'Mangas', cuello: 'Cuello', ribete: 'Puños y ruedo', capucha: 'Capucha', bolsillo: 'Bolsillo', cierre: 'Cierre', cordon: 'Cordón',
}

export type Cara = 'frente' | 'espalda'
export type Capa =
  | { tipo: 'rayas'; colores: string[]; ancho: number; angulo?: number; mangas?: boolean }
  | { tipo: 'banda'; colores: string[]; ancho: number; x?: number; espejo?: boolean }
  | { tipo: 'diagonal'; colores: string[]; ancho: number; angulo: number; y?: number; solo?: Cara; ribete?: string }
  | { tipo: 'mitades'; color: string }
  | { tipo: 'pecho'; colores: string[]; ancho: number; y: number }
  | { tipo: 'hombros'; color: string; y: number; rayos?: boolean; ribete?: string }
  /** `fondo`: color de la línea doble que va por dentro de cada banda; blanca si falta. */
  | { tipo: 'zigzag'; colores: string[]; ancho: number; fondo?: string }
  | { tipo: 'cunas'; color: string }
  | { tipo: 'bandasManga'; colores: string[]; desde: number; hasta: number; inclinacion: number }
  | { tipo: 'cinta'; motivo: 'raices' | 'ronda' | 'lisa'; fondo?: string; color: string; ancho: number }
  | { tipo: 'ranglan'; color: string }
  /** Franjas curvas que nacen en el costado y barren hasta el ruedo; `ancho` es lo que ocupa cada una abajo. */
  | { tipo: 'curvas'; colores: string[]; ancho: number }
  /** Tacos de color sobre la costura del costado: `ancho` hacia adentro, `y` el centro del grupo. */
  | { tipo: 'tacos'; colores: string[]; ancho: number; y: number }

export type Trama = { color: string; opacidad: number; paso: number; motivo: 'tambores' | 'chilingo' }

export type Fuente = 'espalda' | 'piojos' | 'bajada'
export type Arte = {
  id: string
  cara: Cara
  /** Centro del arte en el molde. */
  x: number; y: number
  /** Ancho en cm (para texto y números, alto de la letra). */
  tam: number
  giro?: number
} & (
  /** `opacidad` de 0 a 1: para un arte en tono sobre tono. */
  | { tipo: 'imagen'; src: string; color?: string; opacidad?: number }
  | { tipo: 'texto'; texto: string; fuente: Fuente; color: string }
)

/** Rectángulo de una imagen del estudio: x desde el eje de la prenda, y desde el hombro (o la cintura) hacia abajo. */
export type Marco = { x: number; y: number; w: number; h: number }
export type Panel = Marco & { frente?: string; espalda?: string }
/** Lo impreso en el estudio 2D, por panel, para pintarlo sobre un molde cosido. `ancho` y `largo`: medidas del diseño. */
export type Estampa = { ancho: number; largo: number; cuerpo?: Panel; mangas?: Panel & { eje: [Punto, Punto] } }
/** Prenda sin molde cosido: el volumen se arma inflando su silueta. `abre`: bocas por donde la tela no se cierra. */
export type Dibujo = Marco & { frente: string; espalda: string; abre: Punto[][]; grosor: number; brillo: number; interior: string; /** El dibujo viene sin arrugas ni sombras pintadas: las pone el 3D. */ liso?: boolean }

/** Tela del 3D (ver `telas.ts`). `arrugas`, `brillo` y `textura`: 1 es lo propio de esa tela, 0 nada, 2 el doble. */
export type TelaElegida = { id: TelaId; arrugas?: number; brillo?: number; textura?: number }

export type Diseno = {
  prenda: PrendaId
  /** Si falta, la habitual de esa prenda. */
  tela?: TelaElegida
  colores: { cuerpo: string } & Partial<Record<Parte, string>>
  capas: Capa[]
  trama?: Trama
  arte: Arte[]
  estampa?: Estampa
  /** Si está, se muestra esto y lo demás sólo sirve de referencia. */
  dibujo?: Dibujo
}
