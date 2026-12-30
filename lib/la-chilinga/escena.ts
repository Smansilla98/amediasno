import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { ALTO_RELIEVE, colorDe, escalaDe, pintar, pintarRelieve, preparar, sectorDe } from './pintar'
import type { Diseno, Molde, Parte, PrendaId } from './tipos'
import { MOLDES } from './moldes'
import { armarVolumen } from './volumen'

export type Vista = 'frente' | 'espalda' | 'lateral' | 'tresCuartos'
const ANGULOS: Record<Vista, number> = { frente: 0, tresCuartos: -0.62, lateral: Math.PI / 2, espalda: Math.PI }

type Tela = 'punto' | 'frisa' | 'plano' | 'nylon'
const TELA: Record<PrendaId, Tela> = { camiseta: 'punto', musculosa: 'punto', top: 'punto', short: 'plano', buzo: 'frisa', hoodie: 'frisa', pantalon: 'frisa', recto: 'frisa', campera: 'punto', impermeable: 'nylon' }

// ---------- carga (una vez por página) ----------
let cargador: GLTFLoader | undefined
const modelos = new Map<PrendaId, Promise<THREE.Group>>()
function cargarModelo(prenda: PrendaId) {
  if (!cargador) {
    const draco = new DRACOLoader().setDecoderPath('/la-chilinga/draco/')
    cargador = new GLTFLoader().setDRACOLoader(draco)
  }
  let pedido = modelos.get(prenda)
  if (!pedido) {
    pedido = cargador.loadAsync(`/la-chilinga/modelos/${prenda}.glb?v=${MOLDES[prenda].version}`).then((gltf) => {
      // El modelo trae la oclusión ambiental por vértice: se suaviza para no ensuciar los colores claros.
      const vistas = new Set<THREE.BufferAttribute>()
      gltf.scene.traverse((objeto) => {
        const color = (objeto as THREE.Mesh).geometry?.getAttribute('color') as THREE.BufferAttribute | undefined
        if (!color || vistas.has(color)) return
        vistas.add(color)
        const claro = new Float32Array(color.count * 3)
        for (let i = 0; i < color.count; i++) claro.fill(0.32 + 0.68 * Math.min(1, color.getX(i) * 1.08), i * 3, i * 3 + 3)
        ;(objeto as THREE.Mesh).geometry.setAttribute('color', new THREE.BufferAttribute(claro, 3))
      })
      return gltf.scene
    })
    pedido.catch(() => modelos.delete(prenda))
    modelos.set(prenda, pedido)
  }
  return pedido
}

/** Relieve del tejido, generado: punto (malla en V), frisa (pelusa), plano (tafetán liso) o nylon (tafetán con cuadrícula). */
function relieve(tela: Tela | 'rib') {
  const n = 256, alturas = new Float32Array(n * n)
  let semilla = 11
  const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647 }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n, T = Math.PI * 2
    let h = 0
    if (tela === 'punto') h = Math.pow(Math.abs(Math.sin(T * 5 * u)), 0.6) * 0.7 + 0.45 * Math.sin(T * 10 * v + 2.4 * Math.abs(Math.sin(T * 5 * u)))
    else if (tela === 'nylon') h = 0.16 * (Math.sin(T * 32 * u) + Math.sin(T * 32 * v)) + (x % 64 < 3 || y % 64 < 3 ? 0.3 : 0)
    else if (tela === 'plano') h = 0.2 * (Math.sin(T * 40 * u) * Math.cos(T * 20 * v) + Math.sin(T * 40 * v))
    else if (tela === 'rib') h = Math.pow(Math.abs(Math.sin(T * 4 * u)), 0.5) * 2.4 + 0.12 * Math.sin(T * 24 * v)
    else h = 0.35 * Math.sin(T * 14 * u + 1.5 * Math.sin(T * 7 * v))
    alturas[y * n + x] = h + (tela === 'frisa' ? 1.1 : 0.22) * azar()
  }
  const datos = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, dx = alturas[y * n + ((x + 1) % n)] - alturas[y * n + ((x + n - 1) % n)], dy = alturas[((y + 1) % n) * n + x] - alturas[((y + n - 1) % n) * n + x]
    const largo = Math.hypot(dx, dy, 1)
    datos.set([128 - (dx / largo) * 127, 128 - (dy / largo) * 127, 128 + 127 / largo, 255], i * 4)
  }
  const textura = new THREE.DataTexture(datos, n, n)
  textura.wrapS = textura.wrapT = THREE.RepeatWrapping
  textura.generateMipmaps = true
  textura.minFilter = THREE.LinearMipmapLinearFilter
  textura.magFilter = THREE.LinearFilter
  textura.needsUpdate = true
  return textura
}

/** Suma el relieve de la confección al del tejido. three elige uno solo de los dos y además exagera el bump al alejarse. */
function conRelieve(material: THREE.MeshPhysicalMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
      #ifdef USE_BUMPMAP
      {
        float alto = texture2D(bumpMap, vBumpMapUv).x;
        vec2 cambio = bumpScale * vec2(texture2D(bumpMap, vBumpMapUv + dFdx(vBumpMapUv)).x - alto, texture2D(bumpMap, vBumpMapUv + dFdy(vBumpMapUv)).x - alto);
        vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
        float det = dot(sx, r1) * faceDirection;
        normal = normalize(abs(det) * normal - sign(det) * (cambio.x * r1 + cambio.y * r2));
      }
      #endif`)
  }
}

/** Estudio de fotos: fondo claro, un softbox grande arriba a la izquierda, relleno a la derecha y piso que rebota. */
function estudio(renderer: THREE.WebGLRenderer) {
  const escena = new THREE.Scene()
  const panel = (color: number, intensidad: number, ancho: number, alto: number, posicion: [number, number, number]) => {
    const malla = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensidad), side: THREE.DoubleSide }))
    malla.position.set(...posicion); malla.lookAt(0, 0, 0); escena.add(malla)
  }
  escena.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.62, 0.63, 0.65), side: THREE.BackSide })))
  panel(0xffffff, 5.5, 8, 8, [-9, 9, 7]); panel(0xffffff, 2.2, 5, 10, [12, 3, 4]); panel(0xffffff, 3, 8, 5, [2, 9, -11]); panel(0xffffff, 0.35, 24, 24, [0, -11, 0])
  const pmrem = new THREE.PMREMGenerator(renderer)
  const mapa = pmrem.fromScene(escena, 0.035).texture
  pmrem.dispose()
  escena.traverse((objeto) => { const malla = objeto as THREE.Mesh; if (malla.isMesh) { malla.geometry.dispose(); (malla.material as THREE.Material).dispose() } })
  return mapa
}

function soltarVolumen(objeto: THREE.Object3D) {
  const malla = objeto as THREE.Mesh
  if (!malla.isMesh) return
  const material = malla.material as THREE.MeshPhysicalMaterial
  malla.geometry.dispose(); material.map?.dispose(); material.dispose()
}

export class Escena {
  readonly renderer: THREE.WebGLRenderer
  private escena = new THREE.Scene()
  private camara = new THREE.PerspectiveCamera(22, 1, 0.1, 20)
  private controles: OrbitControls
  private raiz = new THREE.Group()
  private sombra: THREE.Mesh
  private lienzo = document.createElement('canvas')
  private textura: THREE.CanvasTexture
  private confeccion?: THREE.CanvasTexture
  private relieves = new Map<string, THREE.DataTexture>()
  private materiales = new Map<string, THREE.MeshPhysicalMaterial>()
  private prenda?: PrendaId
  private diseno?: Diseno
  private medida = new THREE.Vector3(1, 1, 1)
  private turno = 0
  private sucio = true
  private cuadro = 0
  private viva = true
  private destino: number | null = null
  private observador: ResizeObserver
  private antes = 0
  girar = false
  /** Radianes que giró la cámara alrededor de la prenda; lo usa la portada para mover la ronda. */
  alGirar?: (angulo: number) => void

  constructor(private canvas: HTMLCanvasElement, opciones: { zoom?: boolean; resolucion?: number } = {}) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.toneMapping = THREE.NeutralToneMapping // pensado para producto: no corre los colores de marca
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap // el único que respeta `radius`: sombra de softbox, sin borde
    this.escena.environment = estudio(this.renderer)
    this.escena.environmentIntensity = 0.72

    const principal = new THREE.DirectionalLight(0xffffff, 1.9)
    principal.position.set(-1.7, 2.3, 2.4)
    principal.castShadow = true
    principal.shadow.mapSize.set(2048, 2048)
    principal.shadow.radius = 9
    principal.shadow.intensity = 0.6
    principal.shadow.bias = -0.0006
    principal.shadow.normalBias = 0.006
    Object.assign(principal.shadow.camera, { left: -0.9, right: 0.9, top: 0.9, bottom: -0.9, near: 1, far: 6 })
    const contra = new THREE.DirectionalLight(0xffffff, 0.8)
    contra.position.set(2, 1.4, -2.2)
    // Las luces acompañan a la cámara: la espalda se ve tan bien iluminada como el frente.
    this.camara.add(principal, principal.target, contra, contra.target)
    principal.target.position.set(0, 0, -3); contra.target.position.set(0, 0, -3)
    principal.position.z -= 3; contra.position.z -= 3
    this.escena.add(this.camara, this.raiz)

    const maximo = Math.min(4096, this.renderer.capabilities.maxTextureSize)
    this.resolucion = Math.min(opciones.resolucion ?? (window.matchMedia('(pointer: coarse)').matches ? 3072 : 4096), maximo)
    this.textura = this.nuevaTextura()

    this.sombra = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.manchaSombra(), transparent: true, depthWrite: false, toneMapped: false }))
    this.sombra.rotation.x = -Math.PI / 2
    this.escena.add(this.sombra)

    this.controles = new OrbitControls(this.camara, canvas)
    Object.assign(this.controles, { enableDamping: true, dampingFactor: 0.08, enablePan: false, enableZoom: opciones.zoom ?? true, minPolarAngle: 0.7, maxPolarAngle: 1.85, rotateSpeed: 0.8 })
    // En el celular un dedo gira en horizontal y la página sigue desplazándose en vertical.
    canvas.style.touchAction = 'pan-y'
    this.controles.addEventListener('change', () => { this.sucio = true })
    this.controles.addEventListener('start', () => { this.destino = null; this.girar = false; this.alSoltar?.() })
    this.observador = new ResizeObserver(() => this.medir())
    this.observador.observe(canvas.parentElement ?? canvas)
    this.medir()
    this.cuadro = requestAnimationFrame(this.pasar)
  }
  private resolucion: number
  /** Avisa que la persona tomó la prenda (se corta el giro automático). */
  alSoltar?: () => void

  private nuevaTextura() {
    const textura = new THREE.CanvasTexture(this.lienzo)
    textura.colorSpace = THREE.SRGBColorSpace
    textura.flipY = false
    textura.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy())
    return textura
  }

  private manchaSombra() {
    const lienzo = document.createElement('canvas')
    lienzo.width = lienzo.height = 256
    const c = lienzo.getContext('2d')!
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128)
    g.addColorStop(0, 'rgba(20,18,16,.34)'); g.addColorStop(0.45, 'rgba(20,18,16,.15)'); g.addColorStop(1, 'rgba(20,18,16,0)')
    c.fillStyle = g; c.fillRect(0, 0, 256, 256)
    return new THREE.CanvasTexture(lienzo)
  }

  private relieve(tipo: Tela | 'rib') {
    let textura = this.relieves.get(tipo)
    if (!textura) this.relieves.set(tipo, (textura = relieve(tipo)))
    return textura
  }

  /** Muestra un diseño. Si llega otro mientras carga, gana el último. Devuelve false si quedó viejo. */
  async mostrar(diseno: Diseno) {
    const turno = ++this.turno
    if (diseno.dibujo) {
      const volumen = await armarVolumen(diseno.dibujo, this.renderer.capabilities.getMaxAnisotropy())
      if (turno !== this.turno || !this.viva) { volumen.traverse(soltarVolumen); return false }
      this.diseno = diseno
      this.vaciar(); this.prenda = undefined
      this.volumen = volumen
      this.centrar(volumen)
      return true
    }
    const [modelo] = await Promise.all([cargarModelo(diseno.prenda), preparar(diseno)])
    if (turno !== this.turno || !this.viva) return false
    this.diseno = diseno
    if (this.prenda !== diseno.prenda) this.montar(diseno.prenda, modelo)
    pintar(this.lienzo, MOLDES[diseno.prenda], diseno, this.resolucion)
    this.textura.needsUpdate = true
    this.tenir(diseno)
    // La prenda cosida es talle M: se estira hasta las medidas del diseño que lleva impreso.
    const [ex, ey] = diseno.estampa ? escalaDe(MOLDES[diseno.prenda], diseno.estampa) : [1, 1]
    const copia = this.raiz.children[0]
    if (copia && (Math.abs(copia.scale.x - ex) > 0.001 || Math.abs(copia.scale.y - ey) > 0.001)) { copia.position.set(0, 0, 0); copia.scale.set(ex, ey, ex); this.centrar(copia) }
    this.sucio = true
    return true
  }

  private volumen?: THREE.Object3D
  private vaciar() {
    this.raiz.clear()
    this.volumen?.traverse(soltarVolumen)
    this.volumen = undefined
    for (const material of this.materiales.values()) material.dispose()
    this.materiales.clear()
  }

  private montar(prenda: PrendaId, modelo: THREE.Group) {
    this.prenda = prenda
    this.vaciar()
    // Cada prenda tiene otra proporción de molde: la textura se vuelve a subir con el tamaño nuevo.
    this.textura.dispose()
    this.textura = this.nuevaTextura()

    const tela = TELA[prenda], molde: Molde = MOLDES[prenda]
    const plano = document.createElement('canvas')
    pintarRelieve(plano, molde, prenda, this.resolucion)
    this.confeccion?.dispose()
    this.confeccion = new THREE.CanvasTexture(plano)
    this.confeccion.flipY = false
    this.confeccion.anisotropy = this.textura.anisotropy
    const tejido = this.relieve(tela).clone()
    const baldosa = tela === 'nylon' || tela === 'plano' ? 2.4 : tela === 'frisa' ? 2 : 1.25
    tejido.repeat.set((2 * (molde.x1 - molde.x0)) / baldosa, (molde.y1 - molde.y0) / baldosa)
    tejido.anisotropy = 4
    const rib = this.relieve('rib').clone()
    rib.repeat.set(1.6, 1)

    const copia = modelo.clone(true)
    copia.traverse((objeto) => {
      const malla = objeto as THREE.Mesh
      if (!malla.isMesh) return
      const nombre = (malla.material as THREE.Material).name.replace(/[._]\d+$/, '')
      let material = this.materiales.get(nombre)
      if (!material) {
        const conMapa = ['cuerpo', 'tapeta', 'bolsillo'].includes(nombre)
        const acanalado = nombre === 'cuello' && prenda !== 'impermeable'
        const duro = ['cierre', 'tirador'].includes(nombre)
        material = new THREE.MeshPhysicalMaterial({
          name: nombre, map: conMapa ? this.textura : null, vertexColors: malla.geometry.hasAttribute('color'),
          normalMap: duro || nombre.startsWith('cordon') ? null : acanalado ? rib : tejido,
          normalScale: new THREE.Vector2(1, 1).multiplyScalar(acanalado ? 0.55 : tela === 'nylon' || tela === 'plano' ? 0.16 : tela === 'frisa' ? 0.2 : 0.26),
          roughness: duro ? 0.55 : tela === 'nylon' ? 0.5 : prenda === 'campera' ? 0.66 : 0.88,
          sheen: duro ? 0 : tela === 'nylon' ? 0.15 : 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color(0.32, 0.32, 0.32),
          side: nombre === 'interior' ? THREE.DoubleSide : THREE.FrontSide,
        })
        if (nombre === 'cuerpo') { material.bumpMap = this.confeccion ?? null; material.bumpScale = ALTO_RELIEVE; conRelieve(material) }
        this.materiales.set(nombre, material)
      }
      malla.material = material
      malla.castShadow = malla.receiveShadow = true
    })
    this.centrar(copia)
  }

  /** Pone el objeto en el centro, con su sombra y el encuadre a medida. */
  private centrar(copia: THREE.Object3D) {
    copia.updateMatrixWorld(true)
    const caja = new THREE.Box3().setFromObject(copia)
    caja.getSize(this.medida)
    copia.position.sub(caja.getCenter(new THREE.Vector3()))
    if (copia.parent !== this.raiz) this.raiz.add(copia)
    this.sombra.position.y = -this.medida.y / 2 - 0.045
    this.sombra.scale.set(this.medida.x * 1.25, 0.62, 1)
    this.encuadrar()
  }

  private tenir(diseno: Diseno) {
    const poner = (nombre: string, color: string) => { this.materiales.get(nombre)?.color.set(color) }
    for (const [nombre, material] of this.materiales) if (nombre.startsWith('cordon')) material.color.set(colorDe(diseno, 'cordon'))
    poner('cuello', colorDe(diseno, 'cuello')); poner('capucha', colorDe(diseno, 'capucha'))
    poner('cinta', colorDe(diseno, 'cierre')); poner('cierre', colorDe(diseno, 'cierre')); poner('tirador', colorDe(diseno, 'cierre'))
    // El revés de la tela estampada: el color base, lavado.
    this.materiales.get('interior')?.color.set(diseno.colores.cuerpo).lerp(new THREE.Color('#d9d6d0'), diseno.prenda === 'hoodie' || diseno.prenda === 'buzo' ? 0.12 : 0.4)
    const bolsillo = this.materiales.get('bolsillo')
    if (bolsillo) {
      const propio = diseno.colores.bolsillo
      const mapa = propio ? null : this.textura
      if (bolsillo.map !== mapa) { bolsillo.map = mapa; bolsillo.needsUpdate = true }
      bolsillo.color.set(propio ?? '#ffffff')
    }
  }

  /** `zoom` es la distancia relativa a la de encuadre: 1 muestra la prenda entera. */
  private encuadrar(zoom = 1) {
    const mitad = Math.tan((this.camara.fov * Math.PI) / 360)
    const distancia = Math.max((this.medida.y * 1.2) / 2 / mitad, (this.medida.x * 1.14) / 2 / (mitad * this.camara.aspect)) + this.medida.z / 2
    const direccion = this.camara.position.lengthSq() ? this.camara.position.clone().normalize() : new THREE.Vector3(0, 0.04, 1)
    this.camara.position.copy(direccion.multiplyScalar(distancia * zoom))
    this.distancia = distancia
    this.controles.minDistance = distancia * 0.32
    this.controles.maxDistance = distancia * 1.25
    this.controles.target.set(0, 0, 0)
    this.sucio = true
  }

  private distancia = 0
  private zoom() { return this.distancia ? this.camara.position.length() / this.distancia : 1 }

  private medir() {
    const zoom = this.zoom()
    const caja = (this.canvas.parentElement ?? this.canvas).getBoundingClientRect()
    if (!caja.width || !caja.height) return
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
    this.renderer.setSize(caja.width, caja.height, false)
    this.camara.aspect = caja.width / caja.height
    this.camara.updateProjectionMatrix()
    this.encuadrar(zoom)
  }

  /** Gira hasta una vista. `ya` la pone sin animar. */
  mirar(vista: Vista, ya = false) {
    this.girar = false
    this.destino = ANGULOS[vista]
    if (ya) { this.orbitar(this.destino, 1.53); this.destino = null }
  }
  private orbitar(azimut: number, polar: number) {
    const r = this.camara.position.length()
    this.camara.position.setFromSphericalCoords(r, polar, azimut)
    this.camara.lookAt(0, 0, 0)
    this.sucio = true
  }

  private pasar = (ahora: number) => {
    if (!this.viva) return
    this.cuadro = requestAnimationFrame(this.pasar)
    const dt = Math.min(0.05, (ahora - this.antes) / 1000); this.antes = ahora
    if (this.destino !== null) {
      const actual = this.controles.getAzimuthalAngle()
      const falta = Math.atan2(Math.sin(this.destino - actual), Math.cos(this.destino - actual))
      const polar = this.controles.getPolarAngle()
      const paso = 1 - Math.exp(-dt * 6)
      if (Math.abs(falta) < 0.002) this.destino = null
      this.orbitar(actual + falta * paso, polar + (1.53 - polar) * paso)
    } else if (this.girar) this.orbitar(this.controles.getAzimuthalAngle() + dt * 0.45, this.controles.getPolarAngle())
    this.controles.update()
    // Solo se dibuja cuando algo cambió: quieta, la prenda no gasta batería.
    if (!this.sucio) return
    this.sucio = false
    this.alGirar?.(this.controles.getAzimuthalAngle())
    this.renderer.render(this.escena, this.camara)
  }

  /** Qué parte de la prenda hay debajo del puntero (coordenadas de ventana). */
  parteEn(x: number, y: number): Parte | null {
    if (!this.prenda || !this.diseno) return null
    const caja = this.canvas.getBoundingClientRect()
    const rayo = new THREE.Raycaster()
    rayo.setFromCamera(new THREE.Vector2(((x - caja.left) / caja.width) * 2 - 1, 1 - ((y - caja.top) / caja.height) * 2), this.camara)
    const golpe = rayo.intersectObject(this.raiz, true)[0]
    if (!golpe) return null
    const nombre = ((golpe.object as THREE.Mesh).material as THREE.Material).name
    if (nombre.startsWith('cordon')) return 'cordon'
    if (nombre === 'cuello') return nombre
    if (nombre === 'capucha' || nombre === 'bolsillo') return nombre
    if (['cinta', 'cierre', 'tirador'].includes(nombre)) return 'cierre'
    return golpe.uv ? sectorDe(MOLDES[this.prenda], golpe.uv.x, 1 - golpe.uv.y) : 'cuerpo'
  }

  /** Foto: las vistas pedidas, una al lado de la otra. `actual` es el ángulo que se está mirando. Sin `ancho`, el que pida la prenda. */
  async foto(vistas: (Vista | 'actual')[], fondo: string | null, { alto = 2000, ancho: fijo, tipo = 'image/png' }: { alto?: number; ancho?: number; tipo?: string } = {}): Promise<Blob> {
    const posicion = this.camara.position.clone(), aspecto = this.camara.aspect, zoom = this.zoom()
    const ancho = fijo ?? Math.round(alto * Math.max(0.62, Math.min(1.1, (this.medida.x * 1.16) / (this.medida.y * 1.2))))
    const salida = document.createElement('canvas')
    salida.width = ancho * vistas.length; salida.height = alto
    const c = salida.getContext('2d')!
    if (fondo) { c.fillStyle = fondo; c.fillRect(0, 0, salida.width, alto) }
    this.renderer.setPixelRatio(1); this.renderer.setSize(ancho, alto, false)
    this.camara.aspect = ancho / alto; this.camara.updateProjectionMatrix(); this.encuadrar(vistas[0] === 'actual' ? zoom : 1)
    vistas.forEach((vista, i) => {
      if (vista !== 'actual') this.orbitar(ANGULOS[vista], 1.53)
      this.camara.updateMatrixWorld()
      this.renderer.render(this.escena, this.camara)
      c.drawImage(this.canvas, i * ancho, 0)
    })
    this.camara.aspect = aspecto; this.camara.updateProjectionMatrix()
    this.medir()
    this.camara.position.copy(posicion); this.sucio = true
    return new Promise((resolve, reject) => salida.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No se pudo armar la imagen'))), tipo, 0.88))
  }

  /** El molde pintado, frente y espalda, recortado por la línea de corte. */
  moldePintado(): Promise<Blob> {
    const salida = document.createElement('canvas'), { width: ancho, height: alto } = this.lienzo
    salida.width = ancho; salida.height = alto
    const c = salida.getContext('2d')!
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, ancho, alto)
    const m = MOLDES[this.prenda!], escala = ancho / 2 / (m.x1 - m.x0)
    for (const cara of [0, 1]) {
      const { cuello_f, cuello_b, arriba, puno, sisa, abajo, tipo } = m.molde
      const medio = [...(cara ? cuello_b : cuello_f), ...arriba, ...(sisa ?? puno), ...abajo, ...(tipo === 'superior' ? [[0, 0]] : [])]
      const linea = new Path2D()
      for (const [x, y] of [...medio, ...medio.map(([x, y]) => [-x, y]).reverse()]) linea.lineTo((cara * ancho) / 2 + (cara ? m.x1 - x : x - m.x0) * escala, (m.y1 - y) * escala)
      linea.closePath()
      c.save(); c.clip(linea); c.drawImage(this.lienzo, 0, 0); c.restore()
      c.lineWidth = escala * 0.2; c.strokeStyle = '#15110E'; c.stroke(linea)
    }
    return new Promise((resolve, reject) => salida.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No se pudo armar el molde'))), 'image/png'))
  }

  cerrar() {
    this.viva = false
    cancelAnimationFrame(this.cuadro)
    this.observador.disconnect()
    this.controles.dispose()
    for (const material of this.materiales.values()) { material.normalMap?.dispose(); material.dispose() }
    for (const textura of this.relieves.values()) textura.dispose()
    this.volumen?.traverse(soltarVolumen)
    this.textura.dispose()
    this.confeccion?.dispose()
    this.escena.environment?.dispose()
    this.renderer.dispose()
  }
}
