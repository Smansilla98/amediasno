import type { Diseno, PrendaId, TelaElegida } from './tipos'

/**
 * Cómo responde a la luz cada tela en el 3D. Los nombres internos son los mismos que en `estudio/materiales.js`: lo que
 * se elige en el estudio llega tal cual. Para sumar una tela alcanza con una línea acá.
 */
export type Trama = 'punto' | 'frisa' | 'lino' | 'sarga' | 'jean' | 'interlock' | 'ripstop' | 'cuero' | 'pique' | 'polar' | 'tafetan' | 'malla' | 'red' | 'rib' | 'trenza' | 'lona' | 'raso'
export type Pliegue = 'suave' | 'mullido' | 'quebrado' | 'duro' | 'tenso'
export type Tela = {
  nombre: string
  /** Cómo contarla en la página, para las que se ofrecen ahí. */
  detalle?: string
  /** Dibujo del tejido, cuántos cm ocupa la baldosa y cuánto sobresale. */
  trama: Trama; cm: number; relieve: number
  /** Rugosidad de la tela (0 espejo, 1 mate). */
  rugosidad: number
  /** Pelusa que toma luz en los cantos: [cantidad, qué tan difusa]. */
  pelusa: [number, number]
  /** Capa lisa encima, para telas técnicas y cuero: [cantidad, rugosidad]. */
  capa?: [number, number]
  /** Reflejo directo: las telas secas casi no tienen. */
  reflejo: number
  /** Reflejo estirado a lo largo del hilo. */
  hilo?: number
  /** Arrugas del paño, además de la caída que ya trae el molde. */
  pliegue: Pliegue; arrugas: number
  /** Contraste de las sombras entre pliegues y costuras. */
  sombra: number
  /** Cuánto se marcan costuras y pespuntes. */
  costura: number
  /** Diferencia de color entre hebras. */
  grano: number
}

const def = (nombre: string, trama: Trama, cm: number, relieve: number, rugosidad: number, pelusa: Tela['pelusa'], pliegue: Pliegue, arrugas: number, resto: Partial<Tela> = {}): Tela => ({ nombre, trama, cm, relieve, rugosidad, pelusa, pliegue, arrugas, reflejo: 0.5, sombra: 1, costura: 1, grano: 0.12, ...resto })

const LISTA = {
  jersey: def('Algodón', 'punto', 1.6, 0.5, 0.95, [0.45, 0.7], 'suave', 0.55, { detalle: 'Mate y suave, con el punto a la vista.', reflejo: 0.25, grano: 0.12 }),
  fleece: def('Frisa', 'frisa', 5, 0.85, 1, [0.8, 0.85], 'mullido', 0.8, { detalle: 'Abrigada y mullida, sin brillo.', reflejo: 0.12, sombra: 1.5, costura: 1.35, grano: 0.2 }),
  linen: def('Lino', 'lino', 5, 0.95, 0.97, [0.15, 0.8], 'quebrado', 0.85, { detalle: 'Fresca y seca, con fibras irregulares.', reflejo: 0.2, sombra: 1.1, grano: 0.42 }),
  twill: def('Grafa', 'sarga', 2, 0.95, 0.9, [0.1, 0.8], 'duro', 0.7, { detalle: 'Resistente, de sarga diagonal y pespuntes marcados.', reflejo: 0.35, sombra: 1.25, costura: 1.7, grano: 0.24 }),
  lycra: def('Lycra', 'interlock', 0.9, 0.16, 0.44, [0.1, 0.4], 'tenso', 0.45, { detalle: 'Elástica y ceñida, con brillo parejo.', reflejo: 0.9, capa: [0.28, 0.42], sombra: 0.85, costura: 0.7, grano: 0.03 }),
  nylon: def('Impermeable', 'ripstop', 2.4, 0.6, 0.52, [0, 0.5], 'quebrado', 0.9, { detalle: 'Ripstop: cuadrícula que no se desgarra y repele el agua.', reflejo: 0.9, capa: [0.2, 0.42], sombra: 1.15, costura: 1.2, grano: 0.1 }),
  leather: def('Cuero', 'cuero', 5, 0.9, 0.56, [0, 0.5], 'duro', 1, { detalle: 'Granulado, con luces y sombras fuertes.', reflejo: 1, capa: [0.35, 0.34], sombra: 1.7, costura: 1.6, grano: 0.22 }),
  poly: def('Poliéster deportivo', 'malla', 1.5, 0.42, 0.68, [0.2, 0.5], 'suave', 0.5, { detalle: 'Liviana y con microperforado, para sublimar.', reflejo: 0.6, grano: 0.12 }),
  denim: def('Jean', 'jean', 2.4, 1, 0.94, [0.05, 0.8], 'duro', 0.8, { reflejo: 0.3, sombra: 1.35, costura: 1.9, grano: 0.55 }),
  pique: def('Piqué', 'pique', 1.6, 0.8, 0.92, [0.35, 0.7], 'suave', 0.45, { reflejo: 0.25, grano: 0.2 }),
  polar: def('Polar', 'polar', 6, 1.5, 1, [1, 0.95], 'mullido', 0.7, { reflejo: 0.05, sombra: 1.5, costura: 1.2, grano: 0.35 }),
  poplin: def('Popelín', 'tafetan', 1.2, 0.35, 0.8, [0.1, 0.6], 'quebrado', 0.6, { reflejo: 0.45, grano: 0.08 }),
  mesh: def('Malla', 'red', 2, 1.1, 0.78, [0.15, 0.5], 'suave', 0.5, { reflejo: 0.5, grano: 0.5 }),
  french: def('Rústico', 'punto', 2.2, 0.65, 0.97, [0.5, 0.8], 'mullido', 0.55, { reflejo: 0.2, sombra: 1.2, costura: 1.15, grano: 0.15 }),
  rib: def('Morley', 'rib', 2, 1.1, 0.93, [0.4, 0.7], 'tenso', 0.35, { reflejo: 0.25, grano: 0.22 }),
  knit: def('Tejido de punto', 'trenza', 5, 1.4, 0.98, [0.7, 0.9], 'mullido', 0.6, { reflejo: 0.12, sombra: 1.35, grano: 0.3 }),
  satin: def('Satén', 'raso', 1.2, 0.12, 0.34, [0.2, 0.3], 'suave', 1, { reflejo: 1, hilo: 0.6, grano: 0.03 }),
  wool: def('Paño', 'frisa', 4, 0.6, 0.98, [0.7, 0.8], 'mullido', 0.5, { reflejo: 0.12, sombra: 1.3, grano: 0.22 }),
  canvas: def('Lona', 'lona', 2, 1, 0.94, [0.05, 0.8], 'duro', 0.6, { reflejo: 0.25, sombra: 1.2, costura: 1.6, grano: 0.3 }),
  tricot: def('Tricot de poliéster', 'raso', 1.4, 0.25, 0.58, [0.25, 0.4], 'suave', 0.6, { detalle: 'La de los conjuntos de pista: lisa, con un brillo suave.', reflejo: 0.8, hilo: 0.35, grano: 0.06 }),
  // La de la Campera 30 años, a partir de fotos de la prenda real.
  satinada: def('Satinada lisa', 'tafetan', 0.8, 0.14, 0.6, [0.1, 0.5], 'suave', 1.5, { detalle: 'Lisa y liviana, con un brillo suave en los pliegues.', reflejo: 0.6, sombra: 1.15, costura: 1.3, grano: 0.04 }),
} satisfies Record<string, Tela>
export type TelaId = keyof typeof LISTA
export const TELAS: Record<TelaId, Tela> = LISTA
export const esTela = (v: unknown): v is TelaId => typeof v === 'string' && Object.hasOwn(TELAS, v)

/** Las que se ofrecen en la página de cada prenda. En el estudio están todas. */
export const TELAS_A_ELEGIR: TelaId[] = ['jersey', 'poly', 'fleece', 'linen', 'twill', 'lycra', 'nylon', 'leather']

const DE_PRENDA: Record<PrendaId, TelaId> = { camiseta: 'poly', musculosa: 'poly', top: 'poly', short: 'poly', buzo: 'fleece', hoodie: 'fleece', pantalon: 'fleece', recto: 'tricot', campera: 'tricot', impermeable: 'nylon' }
/** Las publicadas antes de que hubiera telas sólo guardaban el brillo del dibujo. */
const habitual = (d: Diseno): TelaId => (d.dibujo ? (d.dibujo.brillo > 0.45 ? 'lycra' : 'jersey') : DE_PRENDA[d.prenda])
export const telaDe = (d: Diseno): Required<TelaElegida> => ({ id: habitual(d), arrugas: 1, brillo: 1, textura: 1, ...d.tela })
