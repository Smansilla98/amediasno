import * as THREE from 'three'
import { cargar } from './pintar'
import type { Dibujo, Punto } from './tipos'

/**
 * Volumen para las prendas sin molde cosido (gorras, vestidos, cortes raros): se infla la silueta del dibujo como un
 * globo de tela. El alto de cada punto sale de resolver Poisson adentro de la silueta, así una manga queda más fina
 * que el torso sin tener que decirle cuál es cuál. En las bocas (cuello, ruedo, puños) la tela no se cierra.
 */
const CELDAS = 230

function silueta(imagen: HTMLImageElement, nx: number, ny: number) {
  const lienzo = document.createElement('canvas')
  lienzo.width = nx; lienzo.height = ny
  const c = lienzo.getContext('2d', { willReadFrequently: true })!
  c.imageSmoothingQuality = 'high'
  c.drawImage(imagen, 0, 0, nx, ny)
  const datos = c.getImageData(0, 0, nx, ny).data
  return Float32Array.from({ length: nx * ny }, (_, i) => datos[i * 4 + 3] / 255)
}
const dentro = (forma: Punto[], x: number, y: number) => {
  let si = false
  for (let i = 0, j = forma.length - 1; i < forma.length; j = i++) {
    const a = forma[i], b = forma[j]
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) si = !si
  }
  return si
}

/** Media profundidad en cm de cada celda, y cuáles son boca. */
function inflar(frente: Float32Array, espalda: Float32Array, d: Dibujo, nx: number, ny: number, paso: number) {
  const tipo = new Uint8Array(nx * ny) // 0 afuera, 1 tela, 2 boca
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i
    if (frente[k] > 0.5 || espalda[j * nx + nx - 1 - i] > 0.5) tipo[k] = 1
    else if (d.abre.some((boca) => dentro(boca, d.x + (i + 0.5) * paso, d.y + (j + 0.5) * paso))) tipo[k] = 2
  }
  const alto = new Float32Array(nx * ny), n = Math.max(nx, ny), w = 2 / (1 + Math.sin(Math.PI / n)), fuente = 2 * paso * paso
  for (let vuelta = 0; vuelta < 2 * n; vuelta++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const k = j * nx + i, t = tipo[k]
    if (!t) continue
    const h = alto[k]
    let suma = fuente
    for (const v of [k - 1, k + 1, k - nx, k + nx]) suma += tipo[v] ? alto[v] : t === 2 ? h : 0
    alto[k] = h + w * (suma / 4 - h)
  }
  return { z: alto.map((h) => { const s = Math.sqrt(Math.max(0, h)); return s * (0.36 + 0.34 * Math.exp(-s / 8)) * d.grosor }), abierto: tipo.map((t) => (t === 2 ? 1 : 0)) }
}

/**
 * Una cara de la prenda. Los vértices que caen justo afuera se corren hasta el contorno exacto de la silueta, con
 * profundidad cero: así el frente y la espalda se encuentran en una costura lisa y no en una escalera de celdas.
 */
function malla(alfa: Float32Array, z: Float32Array, abierto: Uint8Array, d: Dibujo, nx: number, ny: number, paso: number, atras: boolean) {
  const ancho = nx + 1, total = ancho * (ny + 1)
  const cubre = new Float32Array(total), prof = new Float32Array(total), boca = new Uint8Array(total)
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const k = j * ancho + i
    let telas = 0
    for (const [a, b] of [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]]) if (a >= 0 && b >= 0 && a < nx && b < ny) {
      const c = b * nx + a
      cubre[k] += alfa[b * nx + (atras ? nx - 1 - a : a)] / 4 // la imagen de atrás se mira desde atrás
      if (z[c] > 0) { prof[k] += z[c]; telas++ }
      if (abierto[c]) boca[k] = 1
    }
    if (telas) prof[k] /= telas
  }
  const px = new Float32Array(total), py = new Float32Array(total), adentro = (k: number) => cubre[k] >= 0.5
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
      if (n) { px[k] = x / n; py[k] = y / n; prof[k] = boca[k] ? honda / n : 0; break }
    }
  }
  // La cuenta por celdas deja la profundidad rugosa cerca del borde: se alisa sin mover el contorno.
  for (let vuelta = 0; vuelta < 6; vuelta++) for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) {
    const k = j * ancho + i
    if (adentro(k)) prof[k] = prof[k] * 0.4 + (prof[k - 1] + prof[k + 1] + prof[k - ancho] + prof[k + ancho]) * 0.15
  }
  const puntos: number[] = [], uv: number[] = [], caras: number[] = [], indice = new Int32Array(total).fill(-1)
  const vertice = (k: number) => {
    if (indice[k] < 0) {
      indice[k] = puntos.length / 3
      puntos.push((d.x + px[k] * paso) / 100, -(d.y + py[k] * paso) / 100, ((atras ? -1 : 1) * prof[k]) / 100)
      uv.push(atras ? 1 - px[k] / nx : px[k] / nx, py[k] / ny)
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
  geometria.setIndex(caras)
  geometria.computeVertexNormals()
  return geometria
}

export async function armarVolumen(d: Dibujo, anisotropia: number) {
  const [frente, espalda] = await Promise.all([cargar(d.frente), cargar(d.espalda)])
  if (!frente || !espalda) throw new Error('No se pudo cargar el dibujo de la prenda')
  const paso = Math.max(d.w, d.h) / CELDAS, nx = Math.max(8, Math.round(d.w / paso)), ny = Math.max(8, Math.round(d.h / paso))
  const alfas = [silueta(frente, nx, ny), silueta(espalda, nx, ny)], { z, abierto } = inflar(alfas[0], alfas[1], d, nx, ny, paso)
  const grupo = new THREE.Group()
  ;[frente, espalda].forEach((imagen, i) => {
    const mapa = new THREE.Texture(imagen)
    Object.assign(mapa, { colorSpace: THREE.SRGBColorSpace, flipY: false, anisotropy: Math.min(8, anisotropia), needsUpdate: true })
    const geometria = malla(alfas[i], z, abierto, d, nx, ny, paso, i === 1)
    const tela = new THREE.MeshPhysicalMaterial({ name: 'dibujo', map: mapa, alphaTest: 0.2, roughness: 0.92 - 0.42 * d.brillo, sheen: 0.3, sheenRoughness: 0.6, sheenColor: new THREE.Color(0.3, 0.3, 0.3) })
    // El revés: mismo recorte, color liso.
    const reves = new THREE.MeshPhysicalMaterial({ name: 'reves', color: d.interior, map: mapa, alphaTest: 0.2, roughness: 0.95, side: THREE.BackSide })
    reves.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a *= texture2D(map, vMapUv).a;') }
    for (const material of [tela, reves]) { const parte = new THREE.Mesh(geometria, material); parte.castShadow = parte.receiveShadow = true; grupo.add(parte) }
  })
  return grupo
}
