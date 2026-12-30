import type { Arte, Capa, Cara, Diseno, Estampa, Fuente, Marco, Molde, Parte, PrendaId, Punto } from './tipos'
import { PALETA } from './paleta'

/**
 * Pinta un diseño sobre el molde plano de la prenda: mitad izquierda del canvas, el frente; mitad
 * derecha, la espalda (cada una como la ve quien mira). El UV de los modelos es ese mismo molde, así
 * que todo se dibuja en centímetros reales.
 */

const TINTA = '#15110E'
export const MARCA = {
  chilingo: '/la-chilinga/marca/chilingo-hueso.webp',
  logotipo: '/la-chilinga/marca/logotipo-hueso.webp',
  /** A Medias No, que produce la ropa. */
  taller: '/la-chilinga/marca/a-medias-no.webp',
  raices: '/la-chilinga/marca/arte-raices.webp',
  emblema: '/la-chilinga/marca/arte-emblema.webp',
  figuras: [0, 1, 2, 3, 4, 5].map((n) => `/la-chilinga/marca/fig${n}.webp`),
}

// ---------- imágenes ----------
const imagenes = new Map<string, Promise<HTMLImageElement | null>>()
const listas = new Map<string, HTMLImageElement>()
const tenidas = new Map<string, HTMLCanvasElement>()

export function cargar(src: string) {
  let pedido = imagenes.get(src)
  if (!pedido) {
    pedido = new Promise((resolve) => {
      const imagen = new Image()
      imagen.onload = () => { listas.set(src, imagen); resolve(imagen) }
      imagen.onerror = () => { imagenes.delete(src); resolve(null) }
      imagen.src = src
    })
    imagenes.set(src, pedido)
  }
  return pedido
}

/** Carga todo lo que el diseño necesita. Hay que esperarla antes de `pintar`, que es sincrónica. */
export async function preparar(diseno: Diseno) {
  const fuentes = new Set<string>()
  const pedidos: Promise<unknown>[] = []
  for (const pieza of diseno.arte) {
    if (pieza.tipo === 'imagen') pedidos.push(cargar(pieza.src))
    else fuentes.add(FUENTES[pieza.fuente])
  }
  for (const panel of [diseno.estampa?.cuerpo, diseno.estampa?.mangas]) for (const src of [panel?.frente, panel?.espalda]) if (src) pedidos.push(cargar(src))
  if (diseno.trama || diseno.capas.some((capa) => capa.tipo === 'cinta')) pedidos.push(cargar(MARCA.chilingo), cargar(MARCA.logotipo), ...MARCA.figuras.map(cargar))
  for (const fuente of fuentes) pedidos.push(document.fonts.load(`40px ${fuente}`))
  await Promise.all(pedidos)
}

function tenida(src: string, color?: string): CanvasImageSource & { width: number; height: number } | null {
  const imagen = listas.get(src)
  if (!imagen || !color) return imagen ?? null
  const clave = `${src}|${color}`
  const previa = tenidas.get(clave)
  if (previa) return previa
  const lienzo = document.createElement('canvas')
  lienzo.width = imagen.naturalWidth
  lienzo.height = imagen.naturalHeight
  const c = lienzo.getContext('2d')!
  c.drawImage(imagen, 0, 0)
  c.globalCompositeOperation = 'source-in'
  c.fillStyle = color
  c.fillRect(0, 0, lienzo.width, lienzo.height)
  if (tenidas.size > 80) tenidas.clear()
  tenidas.set(clave, lienzo)
  return lienzo
}

const FUENTES: Record<Fuente, string> = { espalda: "'Chilinga Espalda'", piojos: "'Los Piojos Chilinga'", bajada: "'Oswald Chilinga'" }
/** Alto de la mayúscula respecto del cuerpo de cada letra. */
const ALTO_LETRA: Record<Fuente, number> = { espalda: 0.855, piojos: 0.8, bajada: 0.81 }

// ---------- utilidades ----------
type C = CanvasRenderingContext2D
const RAD = Math.PI / 180
const poligono = (c: C, puntos: Punto[]) => { c.beginPath(); puntos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath() }
const espejo = (puntos: Punto[], m: number): Punto[] => puntos.map(([x, y]) => [x * m, y])
const curva = (a: Punto, b: Punto, k: Punto, n = 16): Punto[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * k[0] + t * t * b[0], u * u * a[1] + 2 * u * t * k[1] + t * t * b[1]] })

export function luminancia(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  return (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255
}
const costuraDe = (hex: string) => (luminancia(hex) < 0.2 ? 'rgba(255,255,255,.17)' : 'rgba(0,0,0,.22)')

/** Color de una parte, con la herencia entre partes resuelta. */
export function colorDe(diseno: Diseno, parte: Parte): string {
  const { colores } = diseno
  if (colores[parte]) return colores[parte]
  if (parte === 'cierre') return '#2A2D30'
  if (parte === 'cordon') return PALETA.hueso
  if (parte === 'cuello') return colores.ribete ?? colores.cuerpo
  return colores.cuerpo
}

type Plano = ReturnType<typeof plano>
function plano({ molde }: Molde) {
  const [, hombro] = molde.arriba
  const axila = molde.tipo === 'superior' ? molde.abajo[molde.abajo.length - 3] : ([0, 0] as Punto)
  const ruedo = molde.tipo === 'superior' ? molde.abajo[molde.abajo.length - 1][0] : 0
  const [pe, pi] = [molde.puno[0], molde.puno[molde.puno.length - 1]]
  const puno: Punto = [(pe[0] + pi[0]) / 2, (pe[1] + pi[1]) / 2]
  const conMangas = molde.tipo === 'superior' && !molde.sisa
  const sisa = conMangas ? curva(hombro, axila, [hombro[0] - 3.4, (hombro[1] + axila[1]) / 2 + 1]) : (molde.sisa ?? [])
  const manga: Punto[] = conMangas ? [...sisa, [axila[0] + 1.2, axila[1] - 14], [90, -9], [90, 95], [hombro[0], 95]] : []
  const n: Punto = [pi[0] - pe[0], pi[1] - pe[1]]
  const largoPuno = Math.hypot(n[0], n[1])
  const alto = molde.cuello_f[molde.cuello_f.length - 1][1]
  return { molde, hombro, axila, ruedo, pe, pi, puno, conMangas, sisa, manga, alto, ejePuno: [n[0] / largoPuno, n[1] / largoPuno] as Punto, largoPuno, tipo: molde.tipo }
}

/** Ejecuta `dibujo` recortado al cuerpo, a una manga (con el eje a lo largo de la manga) o a las dos. */
function enManga(c: C, p: Plano, dibujo: (largo: number, m: number) => void) {
  for (const m of [1, -1]) {
    c.save()
    poligono(c, espejo(p.manga, m)); c.clip()
    c.translate(p.hombro[0] * m, p.hombro[1])
    c.rotate(Math.atan2(p.puno[1] - p.hombro[1], (p.puno[0] - p.hombro[0]) * m))
    dibujo(Math.hypot(p.puno[0] - p.hombro[0], p.puno[1] - p.hombro[1]), m)
    c.restore()
  }
}
function enCuerpo(c: C, p: Plano, dibujo: () => void) {
  c.save()
  if (p.conMangas) {
    // Todo menos las mangas.
    c.beginPath(); c.rect(-90, -20, 180, 140)
    for (const m of [1, -1]) espejo(p.manga, m).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    c.clip('evenodd')
  }
  dibujo()
  c.restore()
}

const dentro = (poligono: Punto[], x: number, y: number) => {
  let si = false
  for (let i = 0, j = poligono.length - 1; i < poligono.length; j = i++) {
    const [a, b] = [poligono[i], poligono[j]]
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) si = !si
  }
  return si
}

/** Qué parte del molde hay en un punto de la textura (u, v con v hacia arriba). */
export function sectorDe(molde: Molde, u: number, v: number): Parte {
  const p = plano(molde), el = molde.molde.elastico ?? {}
  const x = Math.abs(((u * 2) % 1) * (molde.x1 - molde.x0) + molde.x0), y = v * (molde.y1 - molde.y0) + molde.y0
  // Distancia a la boca del puño, hacia adentro de la prenda.
  const alPuno = (x - p.pe[0]) * p.ejePuno[1] - (y - p.pe[1]) * p.ejePuno[0]
  if (!molde.molde.sisa && Math.abs(alPuno) < (el.puno?.[0] ?? 1.7) && (p.tipo === 'inferior' ? y < 12 : x > p.pi[0] - 6)) return 'ribete'
  if (p.tipo === 'superior' && y < (el.ruedo?.[0] || 0)) return 'ribete'
  if (p.tipo === 'inferior' && y > p.alto - (el.cintura?.[0] ?? 4)) return 'cuello'
  return p.conMangas && dentro(p.manga, x, y) ? 'mangas' : 'cuerpo'
}

// ---------- capas ----------
/** Recorrido de la cinta: por el hombro y la manga en las prendas de arriba, por el costado en las de abajo. */
function recorrido(p: Plano, ancho: number): Punto[] {
  if (p.tipo === 'inferior') return p.molde.arriba.map(([x, y]) => [x - ancho * 0.5, y])
  const inicio = p.molde.arriba[0]
  return [[inicio[0] - 1, inicio[1] - ancho * 0.52], [p.hombro[0] - ancho * 0.3, p.hombro[1] - ancho * 0.55], ...p.molde.arriba.slice(2).map(([x, y]): Punto => [x - ancho * 0.6, y - ancho * 0.1])]
}

/** Dónde está la costura del costado a cierta altura. */
function costado(p: Plano, y: number) {
  const linea = p.tipo === 'inferior' ? p.molde.arriba : p.molde.abajo
  for (let i = 1; i < linea.length; i++) { const [a, b] = [linea[i - 1], linea[i]]; if (y >= b[1] && a[1] > b[1]) return a[0] + ((b[0] - a[0]) * (Math.min(y, a[1]) - a[1])) / (b[1] - a[1]) }
  return linea[linea.length - 1][0]
}

function porCamino(puntos: Punto[]) {
  const largos = [0]
  for (let i = 1; i < puntos.length; i++) largos.push(largos[i - 1] + Math.hypot(puntos[i][0] - puntos[i - 1][0], puntos[i][1] - puntos[i - 1][1]))
  const total = largos[largos.length - 1]
  return { total, en: (d: number) => {
    let i = 1
    while (i < largos.length - 1 && largos[i] < d) i++
    const [a, b] = [puntos[i - 1], puntos[i]], t = (d - largos[i - 1]) / (largos[i] - largos[i - 1])
    return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, giro: Math.atan2(b[1] - a[1], b[0] - a[0]) }
  } }
}

function estampar(c: C, src: string, x: number, y: number, medida: { ancho?: number; alto?: number }, color?: string, giro = 0) {
  const imagen = tenida(src, color)
  if (!imagen) return
  const proporcion = imagen.width / imagen.height
  const ancho = medida.ancho ?? medida.alto! * proporcion, alto = medida.alto ?? ancho / proporcion
  c.save(); c.translate(x, y); c.rotate(giro); c.scale(1, -1); c.drawImage(imagen, -ancho / 2, -alto / 2, ancho, alto); c.restore()
}

function cinta(c: C, p: Plano, capa: Extract<Capa, { tipo: 'cinta' }>) {
  const { ancho: w } = capa
  for (const m of [1, -1]) {
    const puntos = espejo(recorrido(p, w), m)
    const camino = porCamino(puntos)
    if (capa.fondo) { c.strokeStyle = capa.fondo; c.lineWidth = w; c.lineJoin = 'round'; c.beginPath(); puntos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke() }
    if (capa.motivo === 'ronda') {
      let d = w * 0.8
      for (let k = 0; d < camino.total - w * 0.6; k++) {
        const logo = k % 2 === 1
        const largo = logo ? w * 2.6 : w * 0.9
        const q = camino.en(d + (logo ? largo / 2 : 0))
        const derecho = Math.cos(q.giro) < 0 ? q.giro + Math.PI : q.giro
        if (logo) estampar(c, MARCA.logotipo, q.x, q.y, { ancho: largo }, capa.color, derecho)
        else estampar(c, MARCA.chilingo, q.x, q.y, { alto: w * 0.76 }, capa.color)
        d += logo ? largo + w * 0.8 : w * 0.9
      }
    } else if (capa.motivo === 'raices') {
      // Tres hebras que se trenzan, con tamborcitos colgando: la Banda de Raíces.
      c.strokeStyle = capa.color; c.lineCap = 'round'
      const lado = (d: number, corrido: number) => { const q = camino.en(d); return [q.x - Math.sin(q.giro) * corrido, q.y + Math.cos(q.giro) * corrido] as Punto }
      for (const [fase, grosor, amplitud] of [[0, 0.13, 1], [2.1, 0.075, 0.8], [4.2, 0.045, 0.6]]) {
        c.lineWidth = w * grosor; c.beginPath()
        for (let d = 0; d <= camino.total; d += 0.25) { const [x, y] = lado(d, Math.sin(d / (w * 0.95) + fase) * w * 0.3 * amplitud + Math.sin(d / (w * 0.4) + fase * 2) * w * 0.05); if (d) c.lineTo(x, y); else c.moveTo(x, y) }
        c.stroke()
      }
      for (let d = w * 1.2; d < camino.total - w; d += w * 2.7) {
        const [x, y] = lado(d, Math.sin(d / (w * 0.95)) * w * 0.3)
        estampar(c, MARCA.figuras[Math.round(d) % 5], x, y, { alto: w * 0.95 }, capa.color)
      }
    }
  }
}

function dibujarCapa(c: C, p: Plano, capa: Capa, cara: Cara) {
  const R = 130
  const cy = p.alto / 2
  switch (capa.tipo) {
    case 'rayas': {
      const { ancho: w, colores } = capa
      const tiras = () => { for (let i = -Math.ceil(R / w); i <= R / w; i++) { c.fillStyle = colores[((i % colores.length) + colores.length) % colores.length]; c.fillRect((i - 0.5) * w, -R, w + 0.04, 2 * R) } }
      enCuerpo(c, p, () => { c.translate(0, cy); c.rotate((capa.angulo ?? 0) * RAD); tiras() })
      if (capa.mangas !== false && p.conMangas) enManga(c, p, () => { c.rotate(Math.PI / 2 + (capa.angulo ?? 0) * RAD); tiras() })
      break
    }
    case 'banda':
      enCuerpo(c, p, () => {
        const total = capa.colores.length * capa.ancho
        for (const m of capa.espejo ? [1, -1] : [cara === 'frente' ? 1 : -1]) capa.colores.forEach((color, i) => { c.fillStyle = color; const x = (capa.x ?? 0) - total / 2 + i * capa.ancho; c.fillRect(m > 0 ? x : -x - capa.ancho, -R, capa.ancho + 0.04, 2 * R) })
      })
      break
    case 'diagonal':
      if (capa.solo && capa.solo !== cara) break
      enCuerpo(c, p, () => {
        if (cara === 'espalda') c.scale(-1, 1)
        c.translate(0, capa.y ?? cy); c.rotate(capa.angulo * RAD)
        const total = capa.colores.length * capa.ancho
        capa.colores.forEach((color, i) => { c.fillStyle = color; c.fillRect(-R, -total / 2 + i * capa.ancho, 2 * R, capa.ancho + 0.04) })
        if (capa.ribete) { c.fillStyle = capa.ribete; for (const y of [-total / 2 - 0.3, total / 2]) c.fillRect(-R, y, 2 * R, 0.3) }
      })
      break
    case 'mitades':
      c.fillStyle = capa.color
      c.fillRect(cara === 'frente' ? 0 : -R, -R, R, 2 * R)
      break
    case 'pecho':
      enCuerpo(c, p, () => capa.colores.forEach((color, i) => { c.fillStyle = color; c.fillRect(-R, capa.y - i * capa.ancho, 2 * R, capa.ancho + 0.04) }))
      break
    case 'hombros': {
      const borde: Punto[] = capa.rayos
        ? Array.from({ length: 81 }, (_, i): Punto => [(i - 40) * 1.6, capa.y + (i % 2 ? 0 : 3.4)])
        : [[-R, capa.y], [R, capa.y]]
      c.fillStyle = capa.color
      poligono(c, [...borde, [R, R], [-R, R]]); c.fill()
      if (capa.ribete) { c.strokeStyle = capa.ribete; c.lineWidth = 0.35; c.beginPath(); borde.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke() }
      break
    }
    case 'zigzag':
      enCuerpo(c, p, () => {
        const zig = (y: number) => 3.4 * (4 * Math.abs((((y / 12) % 1) + 1) % 1 - 0.5) - 1)
        const linea = (x0: number, corrido: number): Punto[] => Array.from({ length: 180 }, (_, i): Punto => [x0 + corrido + zig(i * 0.5 - 4), i * 0.5 - 4])
        const w = capa.ancho
        capa.colores.forEach((color, i) => {
          const x0 = (i - (capa.colores.length - 1) / 2) * w * 1.6
          c.fillStyle = color; poligono(c, [...linea(x0, -w / 2), ...linea(x0, w / 2).reverse()]); c.fill()
          c.lineWidth = 0.24
          for (const s of [-1, 1]) for (const [corrido, tinta] of [[w / 2 - 1, capa.fondo ?? 'rgba(255,255,255,.8)'], [w / 2 - 1.6, capa.fondo ?? 'rgba(255,255,255,.8)'], [w / 2 + 0.8, color], [w / 2 + 1.4, color]] as const) {
            c.strokeStyle = tinta; c.beginPath(); linea(x0, s * corrido).forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke()
          }
        })
      })
      break
    case 'cunas':
      c.fillStyle = capa.color
      enCuerpo(c, p, () => { for (const m of [1, -1]) { poligono(c, espejo([[14.5, 95], [60, 95], [60, p.axila[1] - 3], [p.axila[0] + 2, p.axila[1] - 3], [19, p.axila[1] - 11]], m)); c.fill() } })
      break
    case 'bandasManga':
      if (p.conMangas) enManga(c, p, (largo, m) => {
        const paso = (largo * (capa.hasta - capa.desde)) / 100 / capa.colores.length
        const k = Math.tan(capa.inclinacion * RAD) * m
        capa.colores.forEach((color, i) => {
          const a = (largo * capa.desde) / 100 + i * paso - (i ? 0 : 20), b = (largo * capa.desde) / 100 + (i + 1) * paso
          c.fillStyle = color; poligono(c, [[a - k * 40, -40], [b - k * 40, -40], [b + k * 40, 40], [a + k * 40, 40]]); c.fill()
        })
      })
      break
    case 'cinta': cinta(c, p, capa); break
    case 'curvas': {
      const w = capa.ancho, total = w * capa.colores.length, piso = p.tipo === 'inferior' ? p.pe[1] : 0
      enCuerpo(c, p, () => {
        for (const m of [1, -1]) capa.colores.forEach((color, i) => {
          const falta = total - i * w, y = piso + falta * 2, borde = costado(p, y), esquina = costado(p, piso)
          c.fillStyle = color
          poligono(c, espejo([[60, y], ...curva([borde, y], [esquina - falta, piso], [esquina - falta * 0.3, piso + falta * 0.75]), [esquina - falta, -20], [60, -20]], m)); c.fill()
        })
      })
      break
    }
    case 'tacos': {
      const alto = 2.7, paso = 3.7, arriba = capa.y + (paso * capa.colores.length) / 2
      enCuerpo(c, p, () => {
        for (const m of [1, -1]) capa.colores.forEach((color, i) => { const y = arriba - i * paso, x = costado(p, y) - capa.ancho; c.fillStyle = color; c.fillRect(m > 0 ? x : -60, y - alto, 60 - x, alto) })
      })
      break
    }
    case 'ranglan':
      if (p.conMangas) for (const m of [1, -1]) {
        const cuello = cara === 'frente' ? p.molde.cuello_f : p.molde.cuello_b
        const inicio = cuello[Math.round(cuello.length * 0.72)]
        c.strokeStyle = capa.color; c.lineWidth = 0.36
        c.beginPath(); espejo(curva(inicio, p.axila, [15, 60]), m).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke()
      }
  }
}

// ---------- terminaciones ----------
function acanalado(c: C, x0: number, x1: number, y0: number, y1: number, oscuro: boolean) {
  c.fillStyle = oscuro ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.13)'
  for (let x = x0; x < x1; x += 0.42) c.fillRect(x, y0, 0.17, y1 - y0)
}

/** Elástico simple: la tela frunce en pliegues desparejos. Siempre los mismos, para que color y relieve coincidan. */
function frunces(x0: number, x1: number, paso: number) {
  let semilla = 97
  const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647 }
  const lista: { x: number; ancho: number; fuerza: number; corrido: number; largo: number }[] = []
  for (let x = x0; x < x1; x += paso * (0.6 + 0.8 * azar())) lista.push({ x, ancho: paso * (0.3 + 0.4 * azar()), fuerza: 0.45 + 0.55 * azar(), corrido: (azar() - 0.5) * paso * 0.7, largo: 0.4 + 0.6 * azar() })
  return lista
}
function fruncido(c: C, x0: number, x1: number, y0: number, y1: number, oscuro: boolean) {
  for (const f of frunces(x0, x1, 0.95)) {
    c.strokeStyle = oscuro ? `rgba(255,255,255,${0.05 * f.fuerza})` : `rgba(0,0,0,${0.1 * f.fuerza})`; c.lineWidth = f.ancho * 0.6
    c.beginPath(); c.moveTo(f.x, y0); c.lineTo(f.x + f.corrido, y1); c.stroke()
  }
}
/** Marco local de cada puño (o botamanga): x a lo largo de la boca, y hacia adentro de la prenda. */
function enPunos(c: C, p: Plano, dibujo: () => void) {
  for (const m of [1, -1]) {
    c.save()
    c.translate(p.pe[0] * m, p.pe[1]); c.scale(m, 1); c.rotate(Math.atan2(p.ejePuno[1], p.ejePuno[0])); c.scale(1, -1)
    dibujo()
    c.restore()
  }
}

function terminaciones(c: C, p: Plano, diseno: Diseno, cara: Cara) {
  const el = p.molde.elastico ?? {}
  const ribete = colorDe(diseno, 'ribete'), oscuro = luminancia(ribete) < 0.2
  const pespunte = costuraDe(diseno.colores.cuerpo)
  c.lineCap = 'butt'
  const doble = (puntos: Punto[], dy = 0.55) => { c.strokeStyle = pespunte; c.lineWidth = 0.11; c.setLineDash([0.34, 0.16]); for (const k of [0, dy]) { c.beginPath(); puntos.forEach(([x, y], i) => (i ? c.lineTo(x, y + k) : c.moveTo(x, y + k))); c.stroke() } c.setLineDash([]) }
  const nylon = diseno.prenda === 'impermeable' || diseno.prenda === 'campera'

  // Costura de la sisa: una línea hundida y su pespunte.
  if (p.conMangas) for (const m of [1, -1]) {
    const linea = espejo(p.sisa, m)
    c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 0.14; c.beginPath(); linea.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke()
    doble(linea.map(([x, y]): Punto => [x - 0.45 * m, y]), 0)
  }
  // Vivo de las sisas de la musculosa: 1,5 cm a cada lado del corte, la mitad de afuera no se ve.
  if (p.molde.sisa && diseno.colores.ribete) for (const m of [1, -1]) {
    c.strokeStyle = ribete; c.lineWidth = 3; c.beginPath(); espejo(p.molde.sisa, m).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke()
    doble(espejo(p.molde.sisa, m).map(([x, y]): Punto => [x - 1.7 * m, y]), 0)
  }
  // Puños: con elástico van fruncidos; si no, dobladillo.
  if (!p.molde.sisa) enPunos(c, p, () => {
    if (el.puno) {
      c.fillStyle = ribete; c.fillRect(-4, -3, p.largoPuno + 8, 3 + el.puno[0]); fruncido(c, -4, p.largoPuno + 4, -3, el.puno[0], oscuro)
      c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(-4, el.puno[0], p.largoPuno + 8, 0.14)
    } else {
      if (diseno.colores.ribete) { c.fillStyle = ribete; c.fillRect(-4, -3, p.largoPuno + 8, 4.6) }
      doble([[-4, 1.7], [p.largoPuno + 4, 1.7]])
    }
  })
  if (p.tipo === 'superior') {
    if (el.ruedo?.[0]) {
      c.save(); poligono(c, [[-p.ruedo - 0.6, -9], [p.ruedo + 0.6, -9], [p.ruedo + 0.8, el.ruedo[0]], [-p.ruedo - 0.8, el.ruedo[0]]]); c.clip()
      c.fillStyle = ribete; c.fillRect(-40, -9, 80, 9 + el.ruedo[0]); acanalado(c, -40, 40, -9, el.ruedo[0], oscuro)
      c.restore(); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(-p.ruedo - 0.5, el.ruedo[0], 2 * p.ruedo + 1, 0.14)
    } else doble([[-p.ruedo - 1, 2], [p.ruedo + 1, 2]])
    if (nylon && cara === 'frente') for (const m of [1, -1]) { // bolsillos ojal
      c.strokeStyle = 'rgba(0,0,0,.42)'; c.lineWidth = 0.28; c.beginPath(); c.moveTo(14 * m, 11.5); c.lineTo(17.6 * m, 26); c.stroke()
      doble([[14.7 * m, 11.5], [18.3 * m, 26]], 0); doble([[13.3 * m, 11.5], [16.9 * m, 26]], 0)
    }
    if (diseno.prenda === 'hoodie' && cara === 'frente') doble([[-15.9, 8.2], [15.9, 8.2], [15.9, 15.4], [11, 26.4], [-11, 26.4], [-15.9, 15.4], [-15.9, 8.2]], 0)
  } else {
    const alto = el.cintura?.[0] ?? 4, cintura = colorDe(diseno, 'cuello')
    c.fillStyle = cintura; c.fillRect(-40, p.alto - alto, 80, alto + 6); fruncido(c, -40, 40, p.alto - alto, p.alto + 6, luminancia(cintura) < 0.2)
    c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-40, p.alto - alto, 80, 0.14)
    // Tiro, bolsillos y bolsillo trasero.
    const tiro = p.molde.abajo[p.molde.abajo.length - 1][1]
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 0.14; c.beginPath(); c.moveTo(0, tiro - 2); c.lineTo(0, p.alto - alto); c.stroke()
    if (cara === 'frente') for (const m of [1, -1]) { c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 0.25; c.beginPath(); c.moveTo(13.5 * m, p.alto - alto); c.lineTo(21 * m, p.alto - 17); c.stroke(); doble([[12.8 * m, p.alto - alto], [20.3 * m, p.alto - 17]], 0) }
  }
}

function dibujarArte(c: C, pieza: Arte) {
  if (pieza.tipo === 'imagen') { c.globalAlpha = pieza.opacidad ?? 1; estampar(c, pieza.src, pieza.x, pieza.y, { ancho: pieza.tam }, pieza.color, (pieza.giro ?? 0) * RAD); c.globalAlpha = 1; return }
  c.save()
  c.translate(pieza.x, pieza.y); c.rotate((pieza.giro ?? 0) * RAD); c.scale(1, -1)
  // Se escribe grande y se achica: hay navegadores que no dibujan bien letras de menos de 1 px de unidad.
  const k = 100
  c.scale(1 / k, 1 / k)
  c.font = `${(pieza.tam / ALTO_LETRA[pieza.fuente]) * k}px ${FUENTES[pieza.fuente]}`
  c.fillStyle = pieza.color; c.textAlign = 'center'; c.textBaseline = 'alphabetic'
  if (pieza.fuente === 'bajada') c.letterSpacing = `${pieza.tam * 0.06 * k}px`
  c.fillText(pieza.texto, 0, (pieza.tam / 2) * k)
  c.restore()
}

function trama(c: C, p: Plano, diseno: Diseno) {
  const t = diseno.trama!
  c.save(); c.globalAlpha = t.opacidad
  for (let y = -4, fila = 0; y < p.alto + 8; y += t.paso * 0.92, fila++) for (let x = -56 + (fila % 2) * t.paso / 2, n = 0; x < 58; x += t.paso, n++) {
    estampar(c, t.motivo === 'tambores' ? MARCA.figuras[(fila * 2 + n) % 6] : MARCA.chilingo, x, y, { alto: t.paso * 0.56 }, t.color)
  }
  c.restore()
}

/** Cuánto se estira la prenda cosida para llegar a las medidas del diseño. Los pantalones conservan su ancho. */
export function escalaDe(molde: Molde, e: Estampa): Punto {
  const p = plano(molde), entre = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v || 1))
  return p.tipo === 'superior' ? [entre(e.ancho / p.axila[0], 0.85, 1.25), entre(e.largo / p.alto, 0.85, 1.25)] : [1, entre(e.largo / (p.alto - p.pe[1]), 0.8, 1.35)]
}
function estampa(c: C, p: Plano, e: Estampa, molde: Molde, cara: Cara) {
  const poner = (src: string | undefined, m: Marco) => { const imagen = src && listas.get(src); if (imagen) c.drawImage(imagen, m.x, m.y, m.w, m.h) }
  const [ex, ey] = escalaDe(molde, e), { cuerpo, mangas } = e
  if (cuerpo) enCuerpo(c, p, () => { c.translate(0, p.alto); c.scale(p.tipo === 'superior' ? 1 / ex : p.pe[0] / e.ancho, -1 / ey); poner(cuerpo[cara], cuerpo) })
  if (mangas && p.conMangas) {
    // Se hace coincidir el eje de la manga dibujada con el de la manga del molde.
    const [[sx, sy], [px, py]] = mangas.eje, largoDibujo = Math.hypot(px - sx, py - sy)
    enManga(c, p, (largo, m) => { c.scale(largo / largoDibujo, 1 / ex); c.rotate(-Math.atan2(sy - py, (px - sx) * m)); c.translate(-sx * m, sy); c.scale(1, -1); poner(mangas[cara], mangas) })
  }
}

/** Prepara el canvas y corre `dibujo` una vez por cara, ya en centímetros del molde. */
function porCara(lienzo: HTMLCanvasElement, molde: Molde, ancho: number, dibujo: (c: C, p: Plano, cara: Cara) => void) {
  const w = molde.x1 - molde.x0, h = molde.y1 - molde.y0
  const s = ancho / 2 / w
  const alto = Math.round(h * s)
  if (lienzo.width !== ancho || lienzo.height !== alto) { lienzo.width = ancho; lienzo.height = alto }
  const c = lienzo.getContext('2d')!
  const p = plano(molde)
  ;(['frente', 'espalda'] as const).forEach((cara, i) => {
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.save()
    c.beginPath(); c.rect((i * ancho) / 2, 0, ancho / 2, lienzo.height); c.clip()
    c.setTransform(s, 0, 0, -s, (i * ancho) / 2 - molde.x0 * s, molde.y1 * s)
    dibujo(c, p, cara)
    c.restore()
  })
}

/** `ancho` es el de todo el canvas (frente + espalda). */
export function pintar(lienzo: HTMLCanvasElement, molde: Molde, diseno: Diseno, ancho: number) {
  porCara(lienzo, molde, ancho, (c, p, cara) => {
    c.fillStyle = diseno.colores.cuerpo; c.fillRect(-100, -50, 200, 250)
    if (diseno.colores.mangas && p.conMangas) enManga(c, p, () => { c.fillStyle = diseno.colores.mangas!; c.fillRect(-100, -100, 250, 200) })
    // Las cintas y los ribetes van cosidos arriba de la trama estampada.
    const encima = (capa: Capa) => capa.tipo === 'cinta' || capa.tipo === 'ranglan'
    for (const capa of diseno.capas) if (!encima(capa)) dibujarCapa(c, p, capa, cara)
    if (diseno.estampa) estampa(c, p, diseno.estampa, molde, cara)
    if (diseno.trama) trama(c, p, diseno)
    for (const capa of diseno.capas) if (encima(capa)) dibujarCapa(c, p, capa, cara)
    terminaciones(c, p, diseno, cara)
    for (const pieza of diseno.arte) if (pieza.cara === cara) dibujarArte(c, pieza)
  })
}

/** Los logos, números y textos, en blanco sobre negro: dice dónde hay tinta sobre la tela. La trama y las franjas van teñidas, sin espesor. */
export function pintarTinta(lienzo: HTMLCanvasElement, molde: Molde, diseno: Diseno, ancho: number) {
  porCara(lienzo, molde, ancho, (c, _, cara) => {
    c.fillStyle = '#000'; c.fillRect(-100, -50, 200, 250)
    for (const pieza of diseno.arte) if (pieza.cara === cara) dibujarArte(c, { ...pieza, color: '#ffffff' })
  })
}

/** Alto en metros que representa el blanco del relieve; el gris medio es la tela lisa. */
export const ALTO_RELIEVE = 0.0045

/**
 * Relieve de la confección, sobre el mismo molde: costuras hundidas, puntadas, dobladillos y frunces de
 * los elásticos. No depende del diseño, solo de la prenda.
 */
export function pintarRelieve(lienzo: HTMLCanvasElement, molde: Molde, prenda: PrendaId, ancho: number) {
  porCara(lienzo, molde, ancho, (c, p, cara) => {
    const el = p.molde.elastico ?? {}, grueso = ['buzo', 'hoodie', 'pantalon', 'recto'].includes(prenda) ? 1.35 : 1
    c.fillStyle = 'rgb(128,128,128)'; c.fillRect(-100, -50, 200, 250)
    c.lineCap = 'round'; c.lineJoin = 'round'
    const trazo = (puntos: Punto[]) => { c.beginPath(); puntos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke() }
    /** Canaleta (o lomo, con `hondo` negativo) de perfil redondeado: varias pasadas de la misma línea, cada vez más fina. */
    const surco = (puntos: Punto[], w: number, hondo: number) => { c.strokeStyle = hondo > 0 ? `rgba(0,0,0,${hondo / 5})` : `rgba(255,255,255,${-hondo / 5})`; for (let k = 5; k > 0; k--) { c.lineWidth = (w * k) / 5; trazo(puntos) } }
    const puntadas = (puntos: Punto[]) => { surco(puntos, 0.42 * grueso, 0.3); c.lineCap = 'butt'; c.setLineDash([0.27, 0.13]); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 0.12; trazo(puntos); c.setLineDash([]); c.lineCap = 'round' }
    const costura = (puntos: Punto[]) => { surco(puntos, 1.7 * grueso, -0.16); surco(puntos, 0.4 * grueso, 0.62) }
    /** Pliegues que nacen en y0 y se apagan hacia y1. */
    const pliegues = (x0: number, x1: number, y0: number, y1: number, paso: number, fuerza: number, apaga: boolean) => {
      for (const f of frunces(x0, x1, paso)) {
        const fin = apaga ? y0 + (y1 - y0) * f.largo : y1
        for (const [corre, tono] of [[0, '0,0,0'], [f.ancho, '255,255,255']] as const) {
          const g = c.createLinearGradient(0, y0, 0, fin), a = (fuerza * f.fuerza) / 4
          g.addColorStop(0, `rgba(${tono},${a})`); g.addColorStop(1, `rgba(${tono},${apaga ? 0 : a})`)
          c.strokeStyle = g; c.lineCap = 'butt'
          for (let k = 4; k > 0; k--) { c.lineWidth = (f.ancho * 1.5 * k) / 4; trazo([[f.x + corre, y0], [f.x + corre + f.corrido, fin]]) }
        }
      }
      c.lineCap = 'round'
    }
    /** Dobladillo: la tela doble queda más alta y la costura la frunce apenas. */
    const dobladillo = (x0: number, x1: number, alto: number) => {
      c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x0, -9, x1 - x0, 9 + alto + 0.25)
      pliegues(x0, x1, alto + 0.4, 0, 1.5, 0.14, true); pliegues(x0, x1, alto - 0.2, alto + 2.6, 1.7, 0.13, true)
      puntadas([[x0, alto - 0.42], [x1, alto - 0.42]]); puntadas([[x0, alto], [x1, alto]])
    }

    // Costuras del borde del molde: hombros, mangas y costados.
    for (const m of [1, -1]) {
      costura(espejo(p.molde.arriba, m)); costura(espejo(p.molde.abajo, m))
      if (p.conMangas) { costura(espejo(p.sisa, m)); puntadas(espejo(p.sisa, m).map(([x, y]): Punto => [x - 0.6 * m, y])) }
      if (p.molde.sisa) { surco(espejo(p.molde.sisa, m), 3.3, -0.12); puntadas(espejo(p.molde.sisa, m).map(([x, y]): Punto => [x - 1.5 * m, y])) }
    }
    // Pespunte que sostiene la tira del cuello.
    if (p.tipo === 'superior' && prenda !== 'hoodie') { const cuello = cara === 'frente' ? p.molde.cuello_f : p.molde.cuello_b; for (const m of [1, -1]) puntadas(espejo(cuello, m).map(([x, y]): Punto => [x * 1.06, y - 0.8])) }

    if (!p.molde.sisa) enPunos(c, p, () => {
      if (el.puno) {
        const alto = el.puno[0], fin = p.largoPuno + 4
        pliegues(-4, fin, -3, alto, 0.95, 0.62, false)
        pliegues(-4, fin, alto, alto + 7, 1.3, 0.5, true)
        surco([[-4, alto], [fin, alto]], 0.7, 0.7)
        if (alto > 4) for (const t of [1 / 3, 2 / 3]) puntadas([[-4, alto * t], [fin, alto * t]])
      } else dobladillo(-4, p.largoPuno + 4, 2.2)
    })
    if (p.tipo === 'superior') {
      const alto = el.ruedo?.[0]
      if (alto) {
        c.save(); poligono(c, [[-p.ruedo - 0.6, -9], [p.ruedo + 0.6, -9], [p.ruedo + 0.8, alto], [-p.ruedo - 0.8, alto]]); c.clip()
        c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineCap = 'butt'
        for (const w of [0.2, 0.1]) { c.lineWidth = w; for (let x = -40; x < 40; x += 0.42) trazo([[x + 0.085, -9], [x + 0.085, alto]]) }
        c.restore()
        pliegues(-p.ruedo, p.ruedo, alto, alto + 6, 2, 0.34, true); surco([[-p.ruedo - 0.5, alto], [p.ruedo + 0.5, alto]], 0.7, 0.7)
      } else dobladillo(-p.ruedo - 1, p.ruedo + 1, 2.3)
      if ((prenda === 'impermeable' || prenda === 'campera') && cara === 'frente') for (const m of [1, -1]) {
        surco([[14.7 * m, 11.5], [18.3 * m, 26]], 1.5, -0.4); surco([[14 * m, 11.5], [17.6 * m, 26]], 0.5, 0.9)
        puntadas([[15.5 * m, 11.5], [19.1 * m, 26]]); puntadas([[13.2 * m, 11.5], [16.8 * m, 26]])
      }
      if (prenda === 'hoodie' && cara === 'frente') { const bolsillo: Punto[] = [[-15.9, 8.2], [15.9, 8.2], [15.9, 15.4], [11, 26.4], [-11, 26.4], [-15.9, 15.4], [-15.9, 8.2]]; puntadas(bolsillo); puntadas(bolsillo.map(([x, y]) => [x * 0.955, 17.3 + (y - 17.3) * 0.94])) }
    } else {
      const alto = el.cintura?.[0] ?? 4, base = p.alto - alto, tiro = p.molde.abajo[p.molde.abajo.length - 1][1]
      pliegues(-40, 40, p.alto + 3, base, 0.95, 0.7, false)
      pliegues(-40, 40, base, base - 9, 1.5, 0.5, true)
      surco([[-40, base], [40, base]], 0.7, 0.75)
      for (const t of [1 / 3, 2 / 3]) puntadas([[-40, base + alto * t], [40, base + alto * t]])
      costura([[0, tiro - 2], [0, base]]); puntadas([[0.6, tiro - 2], [0.6, base]])
      if (cara === 'frente') for (const m of [1, -1]) { const boca: Punto[] = [[13.5 * m, base], [21 * m, p.alto - 17]]; surco(boca.map(([x, y]): Punto => [x - 0.6 * m, y]), 1.4, -0.35); surco(boca, 0.55, 0.85); puntadas(boca.map(([x, y]): Punto => [x - 0.8 * m, y])) }
    }
  })
}

export { TINTA }
