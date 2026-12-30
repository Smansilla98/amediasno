import * as THREE from 'three'
import { cargar } from './pintar'
import { TELAS } from './telas'
import { materialDeTela, vestir, type Mapas } from './tejidos'
import type { Dibujo, Punto, TelaElegida } from './tipos'

/**
 * Volumen para las prendas sin molde cosido (gorras, vestidos, cortes raros): se infla la silueta del dibujo como un
 * globo de tela. El alto de cada punto sale de resolver Poisson adentro de la silueta, así una manga queda más fina
 * que el torso sin tener que decirle cuál es cuál. En las bocas (cuello, ruedo, puños) la tela no se cierra.
 */
const CELDAS = 230

/** Qué parte de cada celda tapa el dibujo, de 0 a 1. */
function silueta(imagen: HTMLImageElement, nx: number, ny: number) {
  const K = 4, lienzo = document.createElement('canvas'), ancho = (lienzo.width = nx * K)
  lienzo.height = ny * K
  const c = lienzo.getContext('2d', { willReadFrequently: true })!
  c.imageSmoothingQuality = 'high'
  c.drawImage(imagen, 0, 0, ancho, ny * K)
  const datos = c.getImageData(0, 0, ancho, ny * K).data, alfa = new Float32Array(nx * ny)
  for (let y = 0; y < ny * K; y++) for (let x = 0; x < ancho; x++) alfa[Math.floor(y / K) * nx + Math.floor(x / K)] += datos[(y * ancho + x) * 4 + 3] / 255 / K / K
  return alfa
}
const dentro = (forma: Punto[], x: number, y: number) => {
  let si = false
  for (let i = 0, j = forma.length - 1; i < forma.length; j = i++) {
    const a = forma[i], b = forma[j]
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) si = !si
  }
  return si
}

/** Cuánta tela hay en cada cruce de la grilla (0 a 1): el promedio de las cuatro celdas que lo rodean. */
function cobertura(alfa: Float32Array, nx: number, ny: number, atras: boolean) {
  const cubre = new Float32Array((nx + 1) * (ny + 1))
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) for (const [a, b] of [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]])
    if (a >= 0 && b >= 0 && a < nx && b < ny) cubre[j * (nx + 1) + i] += alfa[b * nx + (atras ? nx - 1 - a : a)] / 4 // la imagen de atrás se mira desde atrás
  return cubre
}

/** Media profundidad en cm de cada cruce, y cuáles son boca. */
function inflar(caras: Float32Array[], d: Dibujo, nx: number, ny: number, paso: number) {
  const ancho = nx + 1, total = caras[0].length, cubre = caras[0].map((c, k) => Math.max(c, caras[1][k]))
  const boca = cubre.map((c, k) => (c < 0.5 && d.abre.some((b) => dentro(b, d.x + (k % ancho) * paso, d.y + Math.floor(k / ancho) * paso)) ? 1 : 0))
  // El contorno pasa entre dos cruces: tomar la fracción exacta evita que los bordes inclinados queden en escalera.
  const vecinos = [-1, 1, -ancho, ancho], centro = new Float32Array(total), tela = cubre.map((c) => (c >= 0.5 ? 1 : 0))
  for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) {
    const k = j * ancho + i
    if (!tela[k] && !boca[k]) continue
    centro[k] = 4
    for (const v of vecinos) if (!tela[k + v] && !boca[k + v]) {
      if (boca[k]) centro[k]-- // la boca no se cierra: sigue de largo
      else { const t = Math.max(0.12, (cubre[k] - 0.5) / (cubre[k] - cubre[k + v])); centro[k] += (1 - t) / t }
    }
  }
  const alto = new Float32Array(total), n = Math.max(nx, ny), w = 2 / (1 + Math.sin(Math.PI / n)), fuente = 2 * paso * paso
  for (let vuelta = 0; vuelta < 2 * n; vuelta++) for (let k = ancho; k < total - ancho; k++) {
    if (!centro[k]) continue
    alto[k] += w * ((fuente + alto[k - 1] + alto[k + 1] + alto[k - ancho] + alto[k + ancho]) / centro[k] - alto[k])
  }
  const prof = alto.map((h) => { const s = Math.sqrt(Math.max(0, h)); return s * (0.36 + 0.34 * Math.exp(-s / 8)) * d.grosor })
  return { prof, boca, sobra: [1, ancho].map((eje) => sobrante(prof, centro, ancho, n, eje)) }
}

/**
 * Donde la superficie se va para atrás hay más tela que la que se ve de frente. Cuánta sobra a lo ancho (eje 1) o a lo
 * alto (eje = ancho de la grilla) se reparte por mínimos cuadrados: así el tejido no se estira en los costados ni salta
 * en la axila o la entrepierna.
 */
function sobrante(prof: Float32Array, centro: Float32Array, ancho: number, vueltas: number, eje: number) {
  const total = prof.length, u = new Float32Array(total), lado = eje === 1 ? ancho : 1, usado = new Uint8Array(total)
  for (let k = ancho; k < total - ancho; k++) if (centro[k]) for (const v of [0, -1, 1, -ancho, ancho]) usado[k + v] = 1
  const lista = Array.from(usado.keys()).filter((k) => usado[k] && k >= ancho && k < total - ancho)
  for (let vuelta = 0; vuelta < vueltas; vuelta++) for (const k of lista) {
    let suma = 0, n = 0
    if (usado[k - eje]) { n++; suma += u[k - eje] + Math.abs(prof[k - eje] - prof[k]) }
    if (usado[k + eje]) { n++; suma += u[k + eje] - Math.abs(prof[k + eje] - prof[k]) }
    if (usado[k - lado]) { n++; suma += u[k - lado] }
    if (usado[k + lado]) { n++; suma += u[k + lado] }
    if (n) u[k] += 1.9 * (suma / n - u[k])
  }
  return u
}

/**
 * Una cara de la prenda. Los cruces que caen justo afuera se corren hasta el contorno exacto de la silueta, con
 * profundidad cero: así el frente y la espalda se encuentran en una costura lisa y no en una escalera de celdas.
 */
function malla(propia: Float32Array, otra: Float32Array, honduras: Float32Array, bocas: Float32Array, [sobraX, sobraY]: Float32Array[], d: Dibujo, nx: number, ny: number, paso: number, atras: boolean) {
  const ancho = nx + 1, total = propia.length, prof = honduras.slice()
  // En la costura las dos caras usan el mismo contorno, para que no quede una rendija.
  const cubre = propia.map((c, k) => (Math.abs(c - otra[k]) < 0.3 ? (c + otra[k]) / 2 : c))
  // Donde la otra cara sigue y ésta no, como en el escote, también está abierto.
  const abierta = (k: number) => bocas[k] > 0 || otra[k] > 0.95
  const px = new Float32Array(total), py = new Float32Array(total), adentro = (k: number) => cubre[k] >= 0.5
  const suelto = (i: number, j: number) => { for (let v = Math.max(0, j - 1); v <= Math.min(ny, j + 1); v++) for (let u = Math.max(0, i - 1); u <= Math.min(nx, i + 1); u++) { const q = v * ancho + u; if (!adentro(q) && abierta(q)) return true } return false }
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const k = j * ancho + i
    px[k] = i; py[k] = j
    if (adentro(k)) continue
    for (const vecinos of [[[1, 0], [-1, 0], [0, 1], [0, -1]], [[1, 1], [1, -1], [-1, 1], [-1, -1]]]) {
      let x = 0, y = 0, n = 0, honda = 0
      for (const [a, b] of vecinos) {
        const u = i + a, v = j + b, q = v * ancho + u
        if (u < 0 || v < 0 || u > nx || v > ny || !adentro(q)) continue
        const t = (0.5 - cubre[k]) / (cubre[q] - cubre[k])
        x += i + a * t; y += j + b * t; honda += prof[q]; n++
      }
      if (n) { px[k] = x / n; py[k] = y / n; prof[k] = suelto(i, j) ? honda / n : 0; break }
    }
  }
  const puntos: number[] = [], uv: number[] = [], tejido: number[] = [], caras: number[] = [], indice = new Int32Array(total).fill(-1)
  const vertice = (k: number) => {
    if (indice[k] < 0) {
      indice[k] = puntos.length / 3
      puntos.push((d.x + px[k] * paso) / 100, -(d.y + py[k] * paso) / 100, ((atras ? -1 : 1) * prof[k]) / 100)
      uv.push(atras ? 1 - px[k] / nx : px[k] / nx, py[k] / ny)
      tejido.push(((atras ? -1 : 1) * (px[k] * paso + sobraX[k])) / d.w, (py[k] * paso + sobraY[k]) / d.h)
    }
    return indice[k]
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * ancho + i
    if (![k, k + 1, k + ancho, k + ancho + 1].some(adentro)) continue
    const [a, b, c, e] = [k, k + 1, k + ancho, k + ancho + 1].map(vertice)
    if (atras) caras.push(a, b, c, b, e, c); else caras.push(a, c, b, b, c, e)
  }
  const geometria = new THREE.BufferGeometry()
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(puntos, 3))
  geometria.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometria.setAttribute('uv1', new THREE.Float32BufferAttribute(tejido, 2))
  geometria.setIndex(caras)
  geometria.computeVertexNormals()
  // En la costura del costado las dos caras comparten la normal: el canto se ve redondo y no como un recorte.
  const normal = geometria.getAttribute('normal')
  for (let i = 0; i < normal.count; i++) if (puntos[i * 3 + 2] === 0) { const x = normal.getX(i), y = normal.getY(i), l = Math.hypot(x, y); if (l > 0.05) normal.setXYZ(i, x / l, y / l, 0) }
  return geometria
}

/** El espesor de la tela: la cara de adentro, y el canto que se ve en cuello, puños y ruedo. `espesor` en cm. */
function espesar(afuera: THREE.BufferGeometry, espesor: number) {
  const p = afuera.getAttribute('position'), n = afuera.getAttribute('normal'), uv = afuera.getAttribute('uv'), uv1 = afuera.getAttribute('uv1'), caras = afuera.index!.array, e = espesor / 100
  const adentro = afuera.clone(), q = adentro.getAttribute('position')
  for (let i = 0; i < q.count; i++) q.setXYZ(i, p.getX(i) - n.getX(i) * e, p.getY(i) - n.getY(i) * e, p.getZ(i) - n.getZ(i) * e)
  // Los lados que usa un solo triángulo son el borde; donde hay profundidad, es una boca.
  const lados = new Map<number, [number, number]>()
  for (let i = 0; i < caras.length; i += 3) for (let k = 0; k < 3; k++) {
    const a = caras[i + k], b = caras[i + ((k + 1) % 3)], vuelta = b * p.count + a
    if (!lados.delete(vuelta)) lados.set(a * p.count + b, [a, b])
  }
  const puntos: number[] = [], uvs: number[] = [], uvs1: number[] = []
  for (const [a, b] of lados.values()) if (p.getZ(a) !== 0 || p.getZ(b) !== 0) for (const [g, i] of [[p, b], [p, a], [q, a], [p, b], [q, a], [q, b]] as const) { puntos.push(g.getX(i), g.getY(i), g.getZ(i)); uvs.push(uv.getX(i), uv.getY(i)); uvs1.push(uv1.getX(i), uv1.getY(i)) }
  const canto = new THREE.BufferGeometry()
  canto.setAttribute('position', new THREE.Float32BufferAttribute(puntos, 3))
  canto.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  canto.setAttribute('uv1', new THREE.Float32BufferAttribute(uvs1, 2))
  canto.computeVertexNormals()
  return { adentro, canto }
}

/** Estira los colores del borde hacia afuera: al achicarse la textura, el transparente de alrededor ensuciaría la costura. */
function sangrar(imagen: HTMLImageElement) {
  const lienzo = document.createElement('canvas'), w = (lienzo.width = imagen.naturalWidth), h = (lienzo.height = imagen.naturalHeight), c = lienzo.getContext('2d')!
  for (const radio of [w / 90, w / 180, w / 400]) for (let i = 0; i < 12; i++) c.drawImage(imagen, radio * Math.cos((i * Math.PI) / 6), radio * Math.sin((i * Math.PI) / 6), w, h)
  c.drawImage(imagen, 0, 0, w, h)
  return lienzo
}

export async function armarVolumen(d: Dibujo, elegida: Required<TelaElegida>, mapas: Mapas, anisotropia: number) {
  const [frente, espalda] = await Promise.all([cargar(d.frente), cargar(d.espalda)])
  if (!frente || !espalda) throw new Error('No se pudo cargar el dibujo de la prenda')
  const paso = Math.max(d.w, d.h) / CELDAS, nx = Math.max(8, Math.round(d.w / paso)), ny = Math.max(8, Math.round(d.h / paso))
  const caras = [frente, espalda].map((imagen, i) => cobertura(silueta(imagen, nx, ny), nx, ny, i === 1)), { prof, boca, sobra } = inflar(caras, d, nx, ny, paso)
  const grupo = new THREE.Group()
  ;[frente, espalda].forEach((imagen, i) => {
    const mapa = new THREE.CanvasTexture(sangrar(imagen))
    Object.assign(mapa, { colorSpace: THREE.SRGBColorSpace, flipY: false, anisotropy: Math.min(8, anisotropia), needsUpdate: true })
    const geometria = malla(caras[i], caras[1 - i], prof, boca, sobra, d, nx, ny, paso, i === 1)
    const tela = materialDeTela({ name: 'dibujo', map: mapa })
    // Las publicadas antes traen arrugas y sombras en la imagen: no se suman otras encima.
    vestir(tela, d.liso ? elegida : { ...elegida, arrugas: 0 }, mapas, d.w, d.h, { canal: 1 })
    const reves = new THREE.MeshStandardMaterial({ name: 'reves', color: d.interior, roughness: 0.95, side: THREE.BackSide })
    const { adentro, canto } = espesar(geometria, TELAS[elegida.id].pliegue === 'mullido' ? 0.45 : 0.25)
    for (const [forma, material] of [[geometria, tela], [adentro, reves], [canto, tela]] as const) { const parte = new THREE.Mesh(forma, material); parte.castShadow = parte.receiveShadow = true; grupo.add(parte) }
  })
  return grupo
}
