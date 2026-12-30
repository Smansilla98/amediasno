import * as THREE from 'three'
import { TELAS, type Pliegue, type Tela, type Trama } from './telas'
import type { TelaElegida } from './tipos'

/**
 * Los mapas de cada tela, generados: ninguna imagen que descargar. Cada tejido es una altura h(u,v) que se repite sin
 * costura; de ahí salen el normalMap y un segundo mapa con la oclusión (R), la rugosidad (G) y el tono de la hebra (B).
 */
const N = 512, T = Math.PI * 2
type Altura = (u: number, v: number) => number

function azaroso(semilla: number) { let s = semilla; return () => (s = (s * 16807) % 2147483647) / 2147483647 }
/** Ruido suave de `cu`×`cv` celdas que empalma en los bordes. */
function ruido(cu: number, cv: number, semilla: number): Altura {
  const azar = azaroso(semilla), g = Float32Array.from({ length: cu * cv }, azar), s = (t: number) => t * t * t * (t * (6 * t - 15) + 10)
  return (u, v) => {
    const x = (((u % 1) + 1) % 1) * cu, y = (((v % 1) + 1) % 1) * cv, i = Math.floor(x), j = Math.floor(y), a = s(x - i), b = s(y - j)
    const G = (p: number, q: number) => g[(q % cv) * cu + (p % cu)]
    return (G(i, j) * (1 - a) + G(i + 1, j) * a) * (1 - b) + (G(i, j + 1) * (1 - a) + G(i + 1, j + 1) * a) * b
  }
}
/** Trama y urdimbre que pasan una por arriba de la otra; `irregular` engrosa hebras al azar. */
function tafetan(hilos: number, irregular: number, semilla: number): Altura {
  const azar = azaroso(semilla), a = Array.from({ length: hilos }, azar), b = Array.from({ length: hilos }, azar)
  return (u, v) => {
    const x = u * hilos, y = v * hilos, i = Math.floor(x) % hilos, j = Math.floor(y) % hilos, p = (x % 1) - 0.5, q = (y % 1) - 0.5, arriba = (i + j) % 2 === 0
    const grueso = arriba ? a[i] : b[j]
    return (arriba ? 1 - 4 * p * p : 1 - 4 * q * q) * (1 - irregular + irregular * 1.7 * grueso) * (arriba ? 1 : 0.85)
  }
}
/** Agujeros o celdas en filas alternadas. */
const pozos = (cols: number, filas: number, radio: number): Altura => (u, v) => {
  const y = v * filas, j = Math.floor(y), x = u * cols + (j % 2 ? 0.5 : 0), d = Math.hypot((x % 1) - 0.5, (y % 1) - 0.5) / radio
  return d < 1 ? -(1 - d * d) : 0
}
const seno = (x: number) => Math.sin(T * x), arco = (x: number, p: number) => Math.pow(Math.abs(Math.sin(Math.PI * x)), p)

const TRAMAS: Record<Trama, () => Altura> = {
  punto: () => (u, v) => { const k = arco(u * 8, 0.6); return k * 0.75 + 0.4 * seno(v * 11 + 0.38 * k) },
  frisa: () => { const a = ruido(120, 120, 3), b = ruido(44, 44, 5), c = ruido(14, 14, 9); return (u, v) => a(u, v) * 1.1 + b(u, v) * 1.1 + c(u, v) * 0.6 },
  lino: () => {
    const hilo = tafetan(56, 0.8, 7), nudos = ruido(6, 56, 13), nudos2 = ruido(56, 6, 17)
    return (u, v) => hilo(u, v) + Math.max(0, nudos(u, v) - 0.68) * 3.4 + Math.max(0, nudos2(u, v) - 0.7) * 3
  },
  sarga: () => { const r = ruido(60, 60, 21); return (u, v) => Math.pow(0.5 + 0.5 * seno(9 * u + 9 * v), 1.3) * 1.5 + 0.22 * seno(27 * u - 27 * v) + r(u, v) * 0.25 },
  jean: () => { const r = ruido(70, 20, 23), s = ruido(20, 20, 29); return (u, v) => Math.pow(0.5 + 0.5 * seno(10 * u + 10 * v), 1.1) * 1.3 + r(u, v) * 0.8 + s(u, v) * 0.4 },
  interlock: () => (u, v) => arco(u * 8, 0.8) * 0.7 + 0.18 * seno(v * 10),
  ripstop: () => {
    const hilo = tafetan(40, 0.15, 31)
    const canto = (x: number) => { const p = (x * 4) % 1; return p < 0.1 ? 1 : 0 }
    return (u, v) => hilo(u, v) * 0.35 + (canto(u) || canto(v) ? 1 : 0)
  },
  cuero: () => {
    const c = 26, azar = azaroso(37), p = Array.from({ length: c * c }, () => [azar(), azar()]), grande = ruido(9, 9, 41)
    return (u, v) => {
      const x = u * c, y = v * c, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9
      for (let m = -1; m < 2; m++) for (let k = -1; k < 2; k++) { const q = p[((j + m + c) % c) * c + ((i + k + c) % c)], d = Math.hypot(i + k + q[0] - x, j + m + q[1] - y); if (d < a) { b = a; a = d } else if (d < b) b = d }
      return Math.pow(Math.min(1, (b - a) / 0.42), 0.6) * 1.5 + grande(u, v) * 0.9
    }
  },
  pique: () => pozos(7, 8, 0.52),
  polar: () => { const a = ruido(26, 26, 43), b = ruido(60, 60, 47), c = ruido(130, 130, 53); return (u, v) => Math.abs(a(u, v) - 0.5) * 3 + Math.abs(b(u, v) - 0.5) * 2 + c(u, v) * 0.7 },
  tafetan: () => tafetan(16, 0.1, 59),
  malla: () => { const g = pozos(8, 10, 0.42); return (u, v) => g(u, v) * 0.9 + 0.15 * arco(u * 16, 1) },
  red: () => pozos(6, 6, 0.4),
  rib: () => (u, v) => arco(u * 6, 0.6) * 1.6 + 0.12 * seno(v * 24),
  trenza: () => (u, v) => { const k = arco(u * 8, 0.7); return k * 1.2 + 0.7 * seno(v * 12 + 0.5 * k) },
  lona: () => tafetan(18, 0.3, 61),
  raso: () => { const r = ruido(90, 8, 67); return (u, v) => 0.35 * seno(24 * u) + r(u, v) * 0.6 },
}

/** Arrugas del paño, en una baldosa de 60 cm. */
const PANO_CM = 60
/** Ruido de gradiente: a diferencia del de valores, no deja ver la grilla en las formas grandes. */
function onda(cu: number, cv: number, semilla: number): Altura {
  const azar = azaroso(semilla), g = Array.from({ length: cu * cv }, () => { const a = azar() * T; return [Math.cos(a), Math.sin(a)] }), s = (t: number) => t * t * t * (t * (6 * t - 15) + 10)
  return (u, v) => {
    const x = (((u % 1) + 1) % 1) * cu, y = (((v % 1) + 1) % 1) * cv, i = Math.floor(x), j = Math.floor(y), p = x - i, q = y - j, a = s(p), b = s(q)
    const G = (m: number, n: number) => { const w = g[((j + n) % cv) * cu + ((i + m) % cu)]; return w[0] * (p - m) + w[1] * (q - n) }
    return (G(0, 0) * (1 - a) + G(1, 0) * a) * (1 - b) + (G(0, 1) * (1 - a) + G(1, 1) * a) * b
  }
}
/**
 * Quiebres sueltos: cada uno es un lomo con dirección, largo y curva propios, de un lado más empinado que del otro.
 * `giro` es cuánto se apartan de `rumbo` (radianes); los tamaños van en fracción de la baldosa.
 */
function quiebres(cuantos: number, rumbo: number, giro: number, [l0, l1]: [number, number], [w0, w1]: [number, number], semilla: number): Altura {
  const azar = azaroso(semilla), entre = (a: number, b: number) => a + (b - a) * azar(), vuelta = (d: number) => d - Math.round(d)
  const lista = Array.from({ length: cuantos }, () => {
    const a = rumbo + (azar() - 0.5) * 2 * giro, w = entre(w0, w1)
    return { x: azar(), y: azar(), c: Math.cos(a), s: Math.sin(a), l: entre(l0, l1), w, h: (azar() < 0.3 ? -1 : 1) * entre(0.45, 1) * (w / w1), k: entre(-1.6, 1.6) }
  })
  return (u, v) => {
    let h = 0
    for (const q of lista) {
      const dx = vuelta(u - q.x), dy = vuelta(v - q.y), a = dx * q.c + dy * q.s, r = a / q.l
      if (r > 1 || r < -1) continue
      const b = -dx * q.s + dy * q.c + q.k * a * a, w = b > 0 ? q.w : q.w * 1.9
      if (b > 3 * w || b < -3 * w) continue
      const punta = 1 - r * r
      h += q.h * punta * punta * Math.exp(-(b * b) / (w * w))
    }
    return h
  }
}
const suma = (...partes: [Altura, number][]): Altura => (u, v) => partes.reduce((h, [f, peso]) => h + f(u, v) * peso, 0)
const VERTICAL = Math.PI / 2
const PLIEGUES: Record<Pliegue, () => Altura> = {
  // Ondas largas y blandas que caen de arriba hacia abajo.
  suave: () => suma([onda(5, 2, 71), 1.3], [quiebres(16, VERTICAL, 0.5, [0.15, 0.32], [0.02, 0.04], 73), 0.4]),
  // Tela gruesa: lomos anchos y pocos.
  mullido: () => suma([onda(4, 3, 79), 1.7], [quiebres(14, VERTICAL, 0.9, [0.14, 0.3], [0.03, 0.055], 83), 0.75]),
  // Tela fina y dura: muchos quiebres chicos para todos lados.
  quebrado: () => suma([onda(4, 3, 89), 1.1], [quiebres(46, VERTICAL, 1.3, [0.08, 0.26], [0.008, 0.022], 97), 0.55], [quiebres(120, 0.6, VERTICAL, [0.03, 0.09], [0.004, 0.009], 101), 0.16]),
  // Tela pesada: pocos quiebres, largos y marcados.
  duro: () => suma([onda(3, 3, 103), 1.6], [quiebres(20, VERTICAL, 1, [0.12, 0.34], [0.014, 0.034], 107), 0.62]),
  // Ceñida al cuerpo: apenas unas tensiones cruzadas.
  tenso: () => suma([onda(2, 5, 109), 0.7], [quiebres(12, 0, 0.5, [0.12, 0.28], [0.014, 0.026], 113), 0.16]),
}

const muestrear = (h: Altura, n: number) => { const s = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) s[y * n + x] = h(x / n, y / n); return s }
function textura(datos: Uint8Array<ArrayBuffer>, n: number) {
  const t = new THREE.DataTexture(datos, n, n)
  Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true })
  return t
}
/** `pendiente` es cuánto pesa la diferencia entre vecinos: define qué tan inclinada queda la superficie. */
function normales(s: Float32Array, n: number, pendiente: number, alfa?: (h: number) => number) {
  const datos = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (s[y * n + ((x + 1) % n)] - s[y * n + ((x + n - 1) % n)]) * pendiente, dy = (s[((y + 1) % n) * n + x] - s[((y + n - 1) % n) * n + x]) * pendiente, l = Math.hypot(dx, dy, 1)
    datos.set([128 - (dx / l) * 127, 128 - (dy / l) * 127, 128 + 127 / l, alfa ? alfa(s[y * n + x]) * 255 : 255], (y * n + x) * 4)
  }
  return datos
}
const rango = (s: Float32Array) => { let a = Infinity, b = -Infinity; for (const h of s) { if (h < a) a = h; if (h > b) b = h } return (h: number) => (h - a) / (b - a || 1) }

type Datos = { normal: Uint8Array<ArrayBuffer>; orm: Uint8Array<ArrayBuffer> }
const tejidos = new Map<Trama, Datos>(), panos = new Map<Pliegue, Uint8Array<ArrayBuffer>>()
function tejido(trama: Trama) {
  let d = tejidos.get(trama)
  if (!d) {
    const s = muestrear(TRAMAS[trama](), N), a01 = rango(s), orm = new Uint8Array(N * N * 4)
    for (let i = 0; i < s.length; i++) { const h = a01(s[i]); orm.set([255 * (0.35 + 0.65 * Math.sqrt(h)), 255 * (1 - 0.34 * h), 255 * h, 255], i * 4) }
    tejidos.set(trama, (d = { normal: normales(s, N, 1.4), orm }))
  }
  return d
}
function pano(pliegue: Pliegue) {
  let d = panos.get(pliegue)
  if (!d) { const n = 256, s = muestrear(PLIEGUES[pliegue](), n), a01 = rango(s); panos.set(pliegue, (d = normales(s, n, 7, a01))) }
  return d
}

/** Mapas de una tela en una escena. Se comparten entre las partes de la prenda. */
export type Mapas = { normal: THREE.DataTexture; orm: THREE.DataTexture; pano: THREE.DataTexture }
export function mapasDe(tela: Tela, anisotropia: number): Mapas {
  const d = tejido(tela.trama), m = { normal: textura(d.normal, N), orm: textura(d.orm, N), pano: textura(pano(tela.pliegue), 256) }
  for (const t of Object.values(m)) t.anisotropy = anisotropia
  return m
}
export const soltarMapas = (m: Mapas) => { for (const t of Object.values(m)) t.dispose() }

type Uniformes = { uPano: { value: THREE.Texture | null }; uPanoEscala: { value: THREE.Vector2 }; uArrugas: { value: number }; uSombra: { value: number }; uGrano: { value: number }; uTinta: { value: THREE.Texture | null } }
const uniformes = (material: THREE.Material) => material.userData.tela as Uniformes

/**
 * Material de tela. Al sombreado físico de three le suma: arrugas del paño, tono de la hebra, sombra por vértice con la
 * fuerza de cada tela, relieve de la confección y, donde hay un logo estampado, la tinta que tapa el tejido.
 */
export function materialDeTela(parametros: THREE.MeshPhysicalMaterialParameters & { tinta?: THREE.Texture }) {
  const { tinta, ...resto } = parametros
  const material = new THREE.MeshPhysicalMaterial(resto)
  const u: Uniformes = { uPano: { value: null }, uPanoEscala: { value: new THREE.Vector2(1, 1) }, uArrugas: { value: 0 }, uSombra: { value: 1 }, uGrano: { value: 0 }, uTinta: { value: tinta ?? null } }
  material.userData.tela = u
  // Los tipos de three no declaran `defines` en este material, pero lo tiene (STANDARD y PHYSICAL).
  if (tinta) Object.assign((material as unknown as { defines: Record<string, string> }).defines, { CON_TINTA: '' })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        uniform sampler2D uPano, uTinta; uniform vec2 uPanoEscala; uniform float uArrugas, uSombra, uGrano;
        float tapado;`)
      .replace('#include <color_fragment>', /* glsl */ `
        tapado = 0.0;
        #if defined(CON_TINTA) && defined(USE_MAP)
          tapado = texture2D(uTinta, vMapUv).r;
        #endif
        // Ninguna tela negra absorbe toda la luz: sin este piso los pliegues desaparecen.
        diffuseColor.rgb = diffuseColor.rgb * 0.99 + 0.009;
        #ifdef USE_COLOR
          diffuseColor.rgb *= pow(vColor, vec3(uSombra));
        #endif
        #ifdef USE_AOMAP
          diffuseColor.rgb *= 1.0 + uGrano * (1.0 - 0.7 * tapado) * (texture2D(aoMap, vAoMapUv).b - 0.55);
        #endif`)
      .replace('#include <roughnessmap_fragment>', /* glsl */ `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.62, tapado * 0.75);`)
      .replace('#include <normal_fragment_maps>', /* glsl */ `
        #ifdef USE_NORMALMAP_TANGENTSPACE
        {
          vec3 hebra = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;
          hebra.xy *= normalScale * (1.0 - 0.6 * tapado);
          vec4 arruga = texture2D(uPano, vNormalMapUv * uPanoEscala);
          hebra.xy += (arruga.xy * 2.0 - 1.0) * uArrugas;
          normal = normalize(tbn * hebra);
          // El fondo de cada arruga recibe menos luz.
          diffuseColor.rgb *= 1.0 - 0.22 * min(1.0, uArrugas * uSombra) * (1.0 - arruga.a);
        }
        #endif
        #ifdef USE_BUMPMAP
        {
          // three elige entre normalMap y bumpMap, y además exagera el bump al alejarse: acá van los dos.
          float alto = texture2D(bumpMap, vBumpMapUv).x;
          vec2 cambio = bumpScale * vec2(texture2D(bumpMap, vBumpMapUv + dFdx(vBumpMapUv)).x - alto, texture2D(bumpMap, vBumpMapUv + dFdy(vBumpMapUv)).x - alto);
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1) * faceDirection;
          normal = normalize(abs(det) * normal - sign(det) * (cambio.x * r1 + cambio.y * r2));
        }
        #endif`)
      // La capa lisa sigue las arrugas: si no, parece un plástico apoyado encima.
      .replace('#include <clearcoat_normal_fragment_begin>', '#ifdef USE_CLEARCOAT\n vec3 clearcoatNormal = normal;\n#endif')
  }
  return material
}

/** Pone una tela en un material. `ancho` y `alto`: cm de tela que cubre el 0–1 de sus UV; `canal`: cuál de los UV. `rib`: tejido propio del cuello. */
export function vestir(material: THREE.MeshPhysicalMaterial, elegida: Required<TelaElegida>, mapas: Mapas, ancho: number, alto: number, { costura = 0, rib, canal = 0 }: { costura?: number; rib?: THREE.Texture; canal?: number } = {}) {
  const tela: Tela = TELAS[elegida.id], brillo = elegida.brillo
  for (const t of [mapas.normal, mapas.orm]) { t.repeat.set(ancho / tela.cm, alto / tela.cm); t.channel = canal }
  const u = uniformes(material)
  material.normalMap = rib ?? mapas.normal
  material.normalScale.setScalar((rib ? 0.75 : tela.relieve) * elegida.textura)
  material.roughnessMap = material.aoMap = rib ? null : mapas.orm
  // El mapa baja la rugosidad donde la hebra asoma: se compensa para que el promedio sea el de la tela.
  material.roughness = Math.min(1, 1 - (1 - tela.rugosidad) * brillo) * (rib ? 1 : 1.12)
  material.sheen = tela.pelusa[0]; material.sheenRoughness = tela.pelusa[1]; material.sheenColor.setScalar(0.42)
  material.clearcoat = Math.min(1, (tela.capa?.[0] ?? 0) * brillo); material.clearcoatRoughness = tela.capa?.[1] ?? 0
  material.specularIntensity = Math.min(1, tela.reflejo * (0.4 + 0.6 * brillo))
  material.anisotropy = rib ? 0 : tela.hilo ?? 0; material.anisotropyRotation = Math.PI / 2
  material.bumpScale = costura * tela.costura
  u.uPano.value = mapas.pano; u.uPanoEscala.value.setScalar(rib ? 0 : tela.cm / PANO_CM)
  u.uArrugas.value = rib ? 0 : tela.arrugas * elegida.arrugas; u.uSombra.value = tela.sombra; u.uGrano.value = tela.grano * elegida.textura
  material.needsUpdate = true
}
