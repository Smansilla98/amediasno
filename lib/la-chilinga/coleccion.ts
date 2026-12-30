import type { Arte, Capa, Diseno, Parte, PrendaId } from './tipos'
import { PALETA } from './paleta'
import { MARCA } from './pintar'
import type { ClaveTabla } from './venta'

const { celeste, naranja, verde, hueso, tinta, rojo, botella, azul } = PALETA

export type Variante = { nombre: string; diseno: Diseno }
export type Producto = {
  slug: string
  nombre: string
  prenda: PrendaId
  epoca: string
  descripcion: string
  tela: string
  tecnica: string
  variantes: Variante[]
  /** Prenda que A Medias No ya fabrica; las demás son propuestas. */
  hecha?: boolean
  /** Lo que sigue lo completa `publicadas.ts` con lo que se editó en el panel. */
  precio?: number
  nota?: string
  tabla?: ClaveTabla
  grupo?: string
  /** Nombre del corte, para las que se dibujaron en el estudio. */
  tipo?: string
  /** Si está, se publicó desde el estudio y sus fotos salen de la base. */
  version?: string
}
export const fotoDe = (p: Pick<Producto, 'slug' | 'version'>, vista: 'tres' | 'frente' | 'espalda') => (p.version ? `/la-chilinga/publicadas/${p.slug}/${vista}?v=${p.version}` : `/la-chilinga/fotos/${p.slug}-${vista}.webp`)

export const GRUPOS: { nombre: string; prendas: PrendaId[] }[] = [
  { nombre: 'Camisetas', prendas: ['camiseta', 'musculosa', 'top'] },
  { nombre: 'Buzos', prendas: ['buzo', 'hoodie'] },
  { nombre: 'Camperas', prendas: ['campera', 'impermeable'] },
  { nombre: 'Shorts y pantalones', prendas: ['short', 'pantalon', 'recto'] },
  { nombre: 'Más prendas', prendas: [] },
]
export const grupoDe = (p: Producto) => p.grupo ?? GRUPOS.find((g) => g.prendas.includes(p.prenda))!.nombre

const marca = (n: string) => `/la-chilinga/marca/${n}.webp`
let n = 0
const id = () => `a${++n}`
type Sin<T> = T extends unknown ? Omit<T, 'id'> : never
const arte = (...piezas: Sin<Arte>[]) => piezas.map((pieza) => ({ ...pieza, id: id() }) as Arte)

const sello = (cual: 'tricolor' | 'blanco-negro' | 'anillo-naranja', x: number, y: number, tam = 8.5): Sin<Arte> => ({ tipo: 'imagen', cara: 'frente', src: marca(`sello-${cual}`), x, y, tam })
const chilingo = (cara: Arte['cara'], x: number, y: number, tam: number, color: string): Sin<Arte> => ({ tipo: 'imagen', cara, src: MARCA.chilingo, x, y, tam, color })
const logotipo = (cara: Arte['cara'], x: number, y: number, tam: number, color: string): Sin<Arte> => ({ tipo: 'imagen', cara, src: MARCA.logotipo, x, y, tam, color })
const numero = (texto: string, cara: Arte['cara'], x: number, y: number, tam: number, color: string): Sin<Arte> => ({ tipo: 'texto', cara, texto, fuente: 'espalda', x, y, tam, color })
const bajada = (cara: Arte['cara'], x: number, y: number, tam: number, color: string, texto = 'ESCUELA POPULAR DEL TAMBOR'): Sin<Arte> => ({ tipo: 'texto', cara, texto, fuente: 'bajada', x, y, tam, color })
/** Cinco chilingos en ronda, logotipo y bajada: la estampa sutil de espalda que prefiere la escuela. */
const espalda = (y: number, color: string): Sin<Arte>[] => [...[-2, -1, 0, 1, 2].map((i) => chilingo('espalda', i * 4.6, y + 6.4, 2.8, color)), logotipo('espalda', 0, y, 17, color), bajada('espalda', 0, y - 3.4, 1, color)]

/** Tono sobre tono: más oscuro que la base, o más claro si la base ya es negra. */
const tono = (base: string) => (base === tinta ? '#FFFFFF' : '#000000')
const tambores = (base: string, opacidad = base === tinta ? 0.075 : 0.15) => ({ color: tono(base), opacidad, paso: 8, motivo: 'tambores' as const })
const variante = (nombre: string, prenda: PrendaId, colores: Diseno['colores'], capas: Capa[], piezas: Sin<Arte>[], extra: Partial<Diseno> = {}): Variante => ({ nombre, diseno: { prenda, colores, capas, arte: arte(...piezas), ...extra } })
const nombres: Record<string, string> = { [celeste]: 'Celeste', [naranja]: 'Naranja', [verde]: 'Verde', [rojo]: 'Roja', [tinta]: 'Negra', [botella]: 'Verde botella', [hueso]: 'Hueso' }
const cada = (bases: string[], armar: (base: string) => Omit<Variante, 'nombre'>): Variante[] => bases.map((base) => ({ nombre: nombres[base], ...armar(base) }))
const sinNombre = (...args: Parameters<typeof variante> extends [string, ...infer R] ? R : never) => ({ diseno: variante('', ...args).diseno })

const DEPORTIVA = 'Poliéster deportivo micro-mesh, 140–150 g/m²'
const FRISA = 'Frisa de algodón peinado, 280–300 g/m²'

export const COLECCION: Producto[] = [
  {
    slug: 'camiseta-zigzag', hecha: true, nombre: 'Camiseta Zigzag', prenda: 'camiseta', epoca: 'Años 90', tela: DEPORTIVA, tecnica: 'Sublimación',
    descripcion: 'Verde, rojo y celeste en zigzag de hombro a ruedo, con doble línea al borde de cada color. Mangas y cuello lisos.',
    variantes: ([['Blanca', '#F5F5F2'], ['Negra', tinta]] as const).map(([nombre, base]) => variante(nombre, 'camiseta', { cuerpo: base }, [{ tipo: 'zigzag', colores: [verde, rojo, celeste], ancho: 11.5, fondo: base }], [])),
  },
  {
    slug: 'top-zigzag', hecha: true, nombre: 'Top Zigzag', prenda: 'top', epoca: 'Años 90', tela: DEPORTIVA, tecnica: 'Sublimación, con vivos negros cosidos',
    descripcion: 'El zigzag cubre todo el top, con vivos negros en cuello, sisas y ruedo. Corto, a la cintura.',
    variantes: [variante('Tricolor', 'top', { cuerpo: '#F5F5F2', cuello: tinta, ribete: tinta }, [{ tipo: 'zigzag', colores: [verde, celeste, verde, naranja, celeste, verde, naranja], ancho: 6.6 }, { tipo: 'pecho', colores: [tinta], ancho: 2.6, y: 0 }], [])],
  },
  {
    slug: 'canguro-tambores', hecha: true, nombre: 'Buzo Raíces y Tambores', prenda: 'hoodie', epoca: 'Clásico deportivo', tela: FRISA, tecnica: 'DTF a todo color; frente a una tinta',
    descripcion: 'Adelante, el chilingo que echa raíces sobre un tambor. Atrás, la ilustración completa: ramas, hojas y los tambores de la escuela alrededor del emblema.',
    variantes: [variante('Negro', 'hoodie', { cuerpo: '#14161D', cordon: '#14161D' }, [], [{ tipo: 'imagen', cara: 'frente', src: MARCA.emblema, x: 0, y: 47, tam: 25 }, { tipo: 'imagen', cara: 'espalda', src: MARCA.raices, x: 0, y: 40, tam: 34 }])],
  },
  {
    slug: 'short-curvas', hecha: true, nombre: 'Short Curvas', prenda: 'short', epoca: 'Años 90', tela: 'Poliéster liviano, 130–150 g/m²', tecnica: 'Paneles cosidos y chilingo a una tinta',
    descripcion: 'Tres franjas curvas nacen en el costado y barren hasta el ruedo. El chilingo, blanco, en la pierna izquierda.',
    variantes: [variante('Negro', 'short', { cuerpo: '#2A2A2B', cordon: '#2A2A2B' }, [{ tipo: 'curvas', colores: [celeste, naranja, verde], ancho: 4.6 }], [chilingo('frente', 13, 17, 6, '#F3F3F1')])],
  },
  {
    slug: 'pantalon-tacos', hecha: true, nombre: 'Pantalón Tacos', prenda: 'recto', epoca: 'Clásico deportivo', tela: 'Tricot de poliéster cepillado, 260 g/m²', tecnica: 'Apliques cosidos y serigrafía a una tinta',
    descripcion: 'Negro entero, con tres tacos de color sobre la costura, a la altura de la rodilla. Logotipo en una pierna y chilingo en la otra. Botamanga recta.',
    variantes: [variante('Negro', 'recto', { cuerpo: '#18191B', cordon: '#18191B' }, [{ tipo: 'tacos', colores: [celeste, naranja, verde], ancho: 3.4, y: 46 }], [logotipo('frente', -13, 76, 11, '#F3F3F1'), bajada('frente', -13, 73.6, 0.72, '#F3F3F1'), chilingo('frente', 13, 75, 6, '#F3F3F1')])],
  },
  {
    slug: 'camiseta-31', nombre: 'Camiseta 31 Franjas', prenda: 'camiseta', epoca: 'Años 80 y 90', tela: DEPORTIVA, tecnica: 'Sublimación, con el sello en DTF',
    descripcion: 'Los tres colores marchando juntos, con el sello como escudo y el cartel TODOS arriba del 31 en la espalda.',
    variantes: [variante('Franjas', 'camiseta', { cuerpo: celeste, cuello: hueso, ribete: verde }, [{ tipo: 'rayas', colores: [celeste, naranja, verde], ancho: 5.2 }],
      [sello('tricolor', 11, 55), numero('31', 'frente', -11, 55, 6, tinta), logotipo('frente', 0, 43, 23, tinta), bajada('frente', 0, 38.6, 1.4, tinta), { tipo: 'imagen', cara: 'espalda', src: marca('todos'), x: 0, y: 60, tam: 17 }, numero('31', 'espalda', 0, 34, 28, tinta)], { trama: { ...tambores(celeste), opacidad: 0.13 } })],
  },
  {
    slug: 'camiseta-87', nombre: 'Camiseta 87', prenda: 'camiseta', epoca: 'Fines de los 90', tela: DEPORTIVA, tecnica: 'Sublimación; número en vinilo textil',
    descripcion: 'Color pleno con la trama de tambores en tono sobre tono. En la espalda, el 87 con un chilingo calado al pie de cada número.',
    variantes: cada([rojo, botella], (base) => sinNombre('camiseta', { cuerpo: base, cuello: hueso }, [{ tipo: 'ranglan', color: hueso }],
      [{ ...chilingo('frente', 0, 25, 22, tono(base)), color: base === botella ? '#0F3F29' : '#A81821' } as Sin<Arte>, sello('tricolor', 11, 55), logotipo('frente', 0, 44, 22, hueso), bajada('frente', 0, 39.8, 1.35, hueso), numero('87', 'espalda', 0, 40, 28, hueso)], { trama: tambores(base) })),
  },
  {
    slug: 'marcha-roja', nombre: 'Camiseta Marcha', prenda: 'camiseta', epoca: 'Fines de los 90', tela: DEPORTIVA, tecnica: 'Sublimación, con el sello en DTF',
    descripcion: 'La camiseta para salir a la calle: ribete ranglan hueso, sello en el pecho y la ronda de muñequitos en la espalda.',
    variantes: cada([rojo, celeste, tinta], (base) => sinNombre('camiseta', { cuerpo: base, cuello: hueso }, [{ tipo: 'ranglan', color: hueso }],
      [sello('tricolor', 11, 55), chilingo('frente', -11, 55, 4.2, hueso), ...[0, 1, 2, 3, 4].map((i): Sin<Arte> => ({ tipo: 'imagen', cara: 'espalda', src: MARCA.figuras[i], x: (i - 2) * 4.6, y: 61, tam: 3.1, color: hueso })), logotipo('espalda', 0, 54.5, 17, hueso), bajada('espalda', 0, 51.1, 1, hueso)], { trama: tambores(base) })),
  },
  {
    slug: 'marcha-98', nombre: 'Camiseta Marcha 98', prenda: 'camiseta', epoca: 'Fines de los 90', tela: DEPORTIVA, tecnica: 'Sublimación y cinta tejida',
    descripcion: 'La Banda Ronda baja del hombro a la manga: chilingos y logotipo alternados, en lugar de las tiras de siempre.',
    variantes: ([[celeste, verde, naranja], [naranja, celeste, verde], [rojo, celeste, hueso]] as const).map(([base, banda, puno]) => variante(nombres[base], 'camiseta', { cuerpo: base, cuello: hueso, ribete: puno }, [{ tipo: 'cinta', motivo: 'ronda', fondo: banda, color: hueso, ancho: 3.6 }, { tipo: 'ranglan', color: hueso }],
      [sello('tricolor', 11, 54), logotipo('frente', -11, 55, 10, hueso), bajada('frente', -11, 52.9, 0.8, hueso), ...espalda(53, hueso)], { trama: tambores(base) })),
  },
  {
    slug: 'franjas-ronda', nombre: 'Camiseta Franjas de la Ronda', prenda: 'camiseta', epoca: 'Años 80 y 90', tela: DEPORTIVA, tecnica: 'Sublimación, con el sello del pecho en DTF',
    descripcion: 'Las tres franjas marchan juntas y, en el centro, va el sello grande en tono sobre tono, con la trama de tamborileros alrededor.',
    variantes: ([['Franja angosta', [naranja, verde, celeste], 5.2, verde], ['Franja ancha', [celeste, naranja, verde], 8.4, naranja]] as const).map(([nombre, colores, ancho, puno]) => variante(nombre, 'camiseta', { cuerpo: colores[0], cuello: hueso, ribete: puno }, [{ tipo: 'rayas', colores: [...colores], ancho }],
      [{ tipo: 'imagen', cara: 'frente', src: marca('sello-blanco-negro'), x: 0, y: 32, tam: 31, opacidad: 0.2 }, sello('blanco-negro', 11, 55, 7), ...espalda(54, hueso)], { trama: { ...tambores(naranja), opacidad: 0.13 } })),
  },
  {
    slug: 'franjas-limpia', nombre: 'Camiseta Franjas Limpia', prenda: 'camiseta', epoca: 'Años 80 y 90', tela: DEPORTIVA, tecnica: 'Sublimación',
    descripcion: 'Las mismas franjas, sin trama ni estampas: solo el sello en el pecho, como una camiseta clásica de club.',
    variantes: [variante('Franja angosta', 'camiseta', { cuerpo: naranja, cuello: hueso, ribete: verde }, [{ tipo: 'rayas', colores: [naranja, verde, celeste], ancho: 5.2 }], [sello('blanco-negro', 11, 55)]),
      variante('Franja ancha', 'camiseta', { cuerpo: celeste, cuello: hueso, ribete: naranja }, [{ tipo: 'rayas', colores: [celeste, naranja, verde], ancho: 8.4 }], [sello('blanco-negro', 11, 55)])],
  },
  {
    slug: 'rayos-92', nombre: 'Remera Rayos 92', prenda: 'camiseta', epoca: 'Principios de los 90', tela: 'Jersey de algodón peinado 24/1', tecnica: 'Serigrafía a tres tintas o DTF',
    descripcion: 'Tres zigzag, uno por color, bajan del hombro al ruedo como los rayos del sello. Las mangas quedan lisas para que el dibujo respire.',
    variantes: ([[hueso, tinta], [tinta, hueso]] as const).map(([base, logo]) => variante(nombres[base], 'camiseta', { cuerpo: base }, [{ tipo: 'zigzag', colores: [verde, naranja, celeste], ancho: 10.5 }], [sello('tricolor', 11, 56.5, 7), logotipo('espalda', 0, 64, 13, logo)], { tela: { id: 'jersey' } })),
  },
  {
    slug: 'campera-pista-72', nombre: 'Campera Pista 72', prenda: 'campera', epoca: 'Años 70', tela: 'Tricot de poliéster cepillado, 260 g/m²', tecnica: 'Cinta bordada y serigrafía a una tinta',
    descripcion: 'El clásico de pista. La Banda de Raíces, una línea orgánica con mini tambores, corre del cuello al puño.',
    variantes: ([[celeste, verde], [verde, celeste], [tinta, celeste]] as const).map(([base, banda]) => variante(nombres[base], 'campera', { cuerpo: base, cuello: naranja, ribete: naranja, cierre: '#2A2D30' }, [{ tipo: 'cinta', motivo: 'raices', color: banda, ancho: 4 }], [chilingo('frente', 11, 53, 5.6, hueso), ...espalda(52, hueso)])),
  },
  {
    slug: 'rompevientos-raices-91', nombre: 'Rompevientos Raíces 91', prenda: 'campera', epoca: '1990–91', tela: 'Nylon taslan con forro de red', tecnica: 'Paneles cosidos y serigrafía',
    descripcion: 'Los rayos del sello se vuelven canesú y un panel diagonal cruza el frente, con la asimetría típica de los 90.',
    variantes: ([[celeste, verde, naranja], [naranja, celeste, verde]] as const).map(([base, canesu, panel]) => variante(nombres[base], 'campera', { cuerpo: base, cuello: canesu, ribete: canesu }, [{ tipo: 'diagonal', colores: [panel], ancho: 7, angulo: -22, y: 32, solo: 'frente', ribete: hueso }, { tipo: 'hombros', color: canesu, y: 56, rayos: true }], [sello(base === naranja ? 'tricolor' : 'anillo-naranja', 11, 47.5, 8), logotipo('espalda', 0, 46, 18, hueso), bajada('espalda', 0, 42.4, 1.05, hueso)], { tela: { id: 'nylon' } })),
  },
  {
    slug: 'impermeable-30', hecha: true, nombre: 'Campera 30 años', prenda: 'impermeable', epoca: 'Edición aniversario', tela: 'Tela liviana satinada, lisa', tecnica: 'Paneles de color cosidos; espalda a una tinta',
    descripcion: 'La campera de los 30 años de la escuela: cuñas de hombro azules, mangas en bloques y tapeta que cubre el cierre.',
    variantes: [variante('Negra', 'impermeable', { cuerpo: '#1A1C21' }, [{ tipo: 'cunas', color: azul }, { tipo: 'bandasManga', colores: [azul, naranja, verde], desde: 14, hasta: 62, inclinacion: 22 }], [chilingo('frente', 11, 54, 6, '#F3F3F1'), logotipo('espalda', 0, 58, 24, '#F3F3F1'), bajada('espalda', 0, 53.4, 1.6, '#F3F3F1'), bajada('espalda', 7.2, 50.8, 1.6, '#F3F3F1', '30 AÑOS')], { tela: { id: 'satinada' } })],
  },
  {
    slug: 'buzo-ronda-86', nombre: 'Buzo Ronda 86', prenda: 'buzo', epoca: 'Años 80', tela: FRISA, tecnica: 'Bloques cosidos y sello en DTF',
    descripcion: 'Un bloque de color cruza hombros y mangas, bien ochentoso. Abajo, la trama de tambores en tono sobre tono.',
    variantes: ([[tinta, celeste, naranja], [celeste, verde, naranja], [naranja, celeste, verde]] as const).map(([base, hombros, rib]) => variante(nombres[base], 'buzo', { cuerpo: base, cuello: rib, ribete: rib }, [{ tipo: 'hombros', color: hombros, y: 55, ribete: hueso }], [sello('tricolor', 0, 47.5, 10), logotipo('espalda', 0, 48.5, 18, hueso), bajada('espalda', 0, 44.9, 1.05, hueso)], { trama: tambores(base) })),
  },
  {
    slug: 'canguro-raices', nombre: 'Buzo canguro Raíces', prenda: 'hoodie', epoca: 'Clásico deportivo', tela: FRISA, tecnica: 'Serigrafía a una tinta y sello en DTF',
    descripcion: 'Adelante, limpio: el chilingo chico en el pecho. Atrás, el sello y la ronda de tamborileros que se juntan debajo.',
    variantes: ([[tinta, naranja], [naranja, verde], [verde, celeste], [celeste, naranja]] as const).map(([base, forro]) => variante(nombres[base], 'hoodie', { cuerpo: base, cordon: base === tinta ? forro : hueso, ...(base === tinta && { capucha: tinta }) }, [], [chilingo('frente', 11, 52, 5, hueso), { ...sello('tricolor', 0, 48, 15), cara: 'espalda' } as Sin<Arte>, ...[0, 1, 2, 3, 4].map((i): Sin<Arte> => ({ tipo: 'imagen', cara: 'espalda', src: MARCA.figuras[i], x: (i - 2) * 6.4, y: 34 - Math.abs(i - 2) * -1.4, tam: 4.6, color: hueso })), logotipo('espalda', 0, 26, 20, hueso)])),
  },
  {
    slug: 'pantalon-pista-72', nombre: 'Pantalón Pista 72', prenda: 'pantalon', epoca: 'Años 70', tela: 'Tricot de poliéster cepillado, 260 g/m²', tecnica: 'Cinta bordada y serigrafía a una tinta',
    descripcion: 'La parte de abajo de la Campera Pista 72: la Banda de Raíces baja por el costado de cada pierna.',
    variantes: ([[tinta, verde], [celeste, verde], [verde, celeste]] as const).map(([base, banda]) => variante(base === tinta ? 'Negro' : nombres[base], 'pantalon', { cuerpo: base, cuello: naranja }, [{ tipo: 'cinta', motivo: 'raices', color: banda, ancho: 4 }], [chilingo('frente', 11.5, 80, 4.6, hueso), logotipo('espalda', -11, 94, 10, hueso)], { tela: { id: 'tricot' } })),
  },
  {
    slug: 'jogger-ronda', nombre: 'Jogger Ronda', prenda: 'pantalon', epoca: 'De los 90 a hoy', tela: FRISA, tecnica: 'Cinta tejida cosida',
    descripcion: 'La cinta de la Marcha 98 baja ahora por el costado de la pierna, con chilingos y logotipo alternados.',
    variantes: ([[tinta, celeste], [verde, celeste], [celeste, naranja], [rojo, celeste]] as const).map(([base, banda]) => variante(({ [tinta]: 'Negro', [rojo]: 'Rojo' } as Record<string, string>)[base] ?? nombres[base], 'pantalon', { cuerpo: base }, [{ tipo: 'cinta', motivo: 'ronda', fondo: banda, color: hueso, ancho: 4.2 }], [logotipo('espalda', -11, 94, 10, hueso)])),
  },
  {
    slug: 'short-pista-72', nombre: 'Short Pista 72', prenda: 'short', epoca: 'Años 70', tela: 'Tricot de poliéster, 220 g/m²', tecnica: 'Cinta bordada y serigrafía a una tinta',
    descripcion: 'La versión de verano del conjunto de pista, con ribete en el ruedo y el chilingo chico en la pierna.',
    variantes: ([[tinta, verde], [celeste, verde], [verde, celeste]] as const).map(([base, banda]) => variante(base === tinta ? 'Negro' : nombres[base], 'short', { cuerpo: base, cuello: naranja, ribete: naranja }, [{ tipo: 'cinta', motivo: 'raices', color: banda, ancho: 3.6 }], [chilingo('frente', 14, 13, 3.8, hueso), logotipo('espalda', -12, 40, 9, hueso)], { tela: { id: 'tricot' } })),
  },
  {
    slug: 'short-ronda', nombre: 'Short Ronda', prenda: 'short', epoca: 'Años 80 y 90', tela: DEPORTIVA, tecnica: 'Sublimación',
    descripcion: 'La parte de abajo del uniforme: trama de tambores, cinta al costado, sello en la pierna y número atrás.',
    variantes: ([[tinta, celeste], [rojo, celeste], ['#F5F5F2', naranja]] as const).map(([base, banda]) => variante(({ [tinta]: 'Negro', [rojo]: 'Rojo' } as Record<string, string>)[base] ?? 'Blanco', 'short', { cuerpo: base, ribete: base === '#F5F5F2' ? tinta : hueso, cuello: base }, [{ tipo: 'cinta', motivo: 'ronda', fondo: banda, color: base === '#F5F5F2' ? tinta : hueso, ancho: 3.8 }], [sello('tricolor', 14, 14, 6), numero('10', 'espalda', 13, 15, 7, base === '#F5F5F2' ? tinta : hueso)], { trama: tambores(base) })),
  },
  {
    slug: 'musculosa-marcha', nombre: 'Musculosa Marcha', prenda: 'musculosa', epoca: 'Básquet de los 90', tela: DEPORTIVA, tecnica: 'Sublimación, con el sello en DTF',
    descripcion: 'La camiseta Marcha sin mangas, con libertad total de brazos para tocar.',
    variantes: ([[tinta, naranja], [celeste, naranja], [naranja, celeste]] as const).map(([base, vivo]) => variante(nombres[base], 'musculosa', { cuerpo: base, cuello: vivo, ribete: vivo }, [], [sello('tricolor', 9.5, 49, 7), logotipo('frente', 0, 38, 21, hueso), bajada('frente', 0, 34, 1.3, hueso), logotipo('espalda', 0, 58, 15, hueso), numero('10', 'espalda', 0, 38, 22, hueso)], { trama: tambores(base) })),
  },
  {
    slug: 'musculosa-franjas', nombre: 'Musculosa Franjas', prenda: 'musculosa', epoca: 'Años 80 y 90', tela: DEPORTIVA, tecnica: 'Sublimación',
    descripcion: 'Celeste, naranja y verde con vivos hueso: la escuela entera en una prenda de verano.',
    variantes: [variante('Franjas', 'musculosa', { cuerpo: celeste, cuello: hueso, ribete: hueso }, [{ tipo: 'rayas', colores: [celeste, naranja, verde], ancho: 5.2 }], [sello('blanco-negro', 9.5, 49, 7), logotipo('espalda', 0, 57, 15, tinta)], { trama: { ...tambores(celeste), opacidad: 0.12 } })],
  },
]

/** Qué partes tienen color propio en cada prenda. */
export const PARTES_DE: Record<PrendaId, Parte[]> = {
  camiseta: ['cuerpo', 'mangas', 'cuello', 'ribete'],
  musculosa: ['cuerpo', 'cuello', 'ribete'],
  top: ['cuerpo', 'cuello', 'ribete'],
  buzo: ['cuerpo', 'mangas', 'cuello', 'ribete'],
  hoodie: ['cuerpo', 'mangas', 'capucha', 'bolsillo', 'ribete', 'cordon'],
  campera: ['cuerpo', 'mangas', 'cuello', 'ribete', 'cierre'],
  impermeable: ['cuerpo', 'mangas', 'cuello', 'ribete'],
  short: ['cuerpo', 'cuello', 'ribete', 'cordon'],
  pantalon: ['cuerpo', 'cuello', 'ribete', 'cordon'],
  recto: ['cuerpo', 'cuello', 'ribete', 'cordon'],
}
