'use client'

import { Fragment, useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import { anotarInteres } from '@/app/actions/contactos'
import { Otras, type Hermana } from '@/components/la-chilinga/otras'
import { DialogoDatos } from '@/components/la-chilinga/pedir-datos'
import { Pedido } from '@/components/la-chilinga/pedido'
import { VISTAS } from '@/components/la-chilinga/visor'
import { PARTES_DE, fotoDe, type Producto } from '@/lib/la-chilinga/coleccion'
import { PALETA } from '@/lib/la-chilinga/paleta'
import type { Escena, Vista } from '@/lib/la-chilinga/escena'
import { MOLDES } from '@/lib/la-chilinga/moldes'
import { MARCA, colorDe, luminancia } from '@/lib/la-chilinga/pintar'
import { aArchivo, deArchivo } from '@/lib/la-chilinga/proyecto'
import { TELAS, TELAS_A_ELEGIR, telaDe } from '@/lib/la-chilinga/telas'
import type { Taller } from '@/lib/la-chilinga/taller'
import { PARTES, PRENDAS, type Arte, type Capa, type Cara, type Diseno, type Fuente, type Parte } from '@/lib/la-chilinga/tipos'

const LETRAS: { fuente: Fuente; nombre: string }[] = [{ fuente: 'piojos', nombre: 'Los Piojos' }, { fuente: 'bajada', nombre: 'Cartel' }, { fuente: 'espalda', nombre: 'Números Chilinga' }]
const esNumero = (a: Arte) => a.tipo === 'texto' && /^\d+$/.test(a.texto)
const FONDOS = ['#F4F5F6', '#FFFFFF', PALETA.celeste, PALETA.naranja, PALETA.verde, PALETA.hueso, '#3A3C41']
const TINTES = [PALETA.celeste, PALETA.naranja, PALETA.verde, PALETA.hueso, PALETA.tinta, PALETA.rojo, PALETA.botella, PALETA.azul, '#FFFFFF', '#8D9196', '#1F2A56', '#F2C230']
const { celeste, naranja, verde, hueso } = PALETA

const esLargo = (d: Diseno) => d.prenda === 'pantalon' || d.prenda === 'recto'
/** El top es más corto: lo que se mide desde el ruedo baja lo mismo. */
const baja = (d: Diseno) => (d.prenda === 'top' ? 14 : 0)
/** Bases para arrancar. Cambian solo el dibujo: los colores de las partes y los logos quedan. */
const DIBUJOS: { nombre: string; capas: (d: Diseno) => Capa[]; soloArriba?: boolean; soloMangas?: boolean }[] = [
  { nombre: 'Liso', capas: () => [] },
  { nombre: 'Franjas', capas: () => [{ tipo: 'rayas', colores: [celeste, naranja, verde], ancho: 5.2 }] },
  { nombre: 'Aros', capas: (d) => [{ tipo: 'rayas', colores: [d.colores.cuerpo, contraste(d)], ancho: 6, angulo: 90 }] },
  { nombre: 'Banda al centro', capas: () => [{ tipo: 'banda', colores: [celeste, naranja, verde], ancho: 4.5 }], soloArriba: true },
  { nombre: 'Banda cruzada', capas: (d) => [{ tipo: 'diagonal', colores: [contraste(d)], ancho: 11, angulo: -52, y: 40 - baja(d) }], soloArriba: true },
  { nombre: 'Mitades', capas: (d) => [{ tipo: 'mitades', color: contraste(d) }] },
  { nombre: 'Pecho tricolor', capas: (d) => [{ tipo: 'pecho', colores: [celeste, naranja, verde], ancho: 4, y: 40 - baja(d) }], soloArriba: true },
  { nombre: 'Rayos del sello', capas: (d) => [{ tipo: 'hombros', color: naranja, y: 54 - baja(d), rayos: true, ribete: hueso }], soloArriba: true },
  { nombre: 'Zigzag', capas: () => [{ tipo: 'zigzag', colores: [verde, naranja, celeste], ancho: 10.5 }] },
  { nombre: 'Franjas curvas', capas: () => [{ tipo: 'curvas', colores: [celeste, naranja, verde], ancho: 4.6 }] },
  { nombre: 'Tacos al costado', capas: (d) => [{ tipo: 'tacos', colores: [celeste, naranja, verde], ancho: 3.4, y: esLargo(d) ? 46 : 14 }] },
  { nombre: 'Banda Ronda', capas: () => [{ tipo: 'cinta', motivo: 'ronda', fondo: naranja, color: hueso, ancho: 4 }] },
  { nombre: 'Banda de Raíces', capas: (d) => [{ tipo: 'cinta', motivo: 'raices', color: contraste(d), ancho: 4 }] },
  { nombre: 'Bloques de manga', capas: () => [{ tipo: 'cunas', color: PALETA.azul }, { tipo: 'bandasManga', colores: [PALETA.azul, naranja, verde], desde: 14, hasta: 62, inclinacion: 22 }], soloMangas: true },
]
const contraste = (d: Diseno) => (luminancia(d.colores.cuerpo) < 0.35 ? hueso : PALETA.tinta)

const LOGOS = [
  { nombre: 'Sello tricolor', src: '/la-chilinga/marca/sello-tricolor.webp', tam: 8.5 },
  { nombre: 'Sello naranja', src: '/la-chilinga/marca/sello-anillo-naranja.webp', tam: 8.5 },
  { nombre: 'Sello blanco y negro', src: '/la-chilinga/marca/sello-blanco-negro.webp', tam: 8.5 },
  { nombre: 'Chilingo', src: MARCA.chilingo, tam: 6, tinta: true },
  { nombre: 'Logotipo', src: MARCA.logotipo, tam: 20, tinta: true },
  { nombre: 'A Medias No', src: MARCA.taller, tam: 5, tinta: true },
  { nombre: 'Raíces y tambores', src: MARCA.raices, tam: 30 },
  { nombre: 'Emblema con tambor', src: MARCA.emblema, tam: 24 },
  { nombre: 'Cartel TODOS', src: '/la-chilinga/marca/todos.webp', tam: 17 },
]
const nombreDe = (pieza: Arte) => pieza.tipo === 'texto' ? `«${pieza.texto}»` : LOGOS.find((l) => l.src === pieza.src)?.nombre ?? (MARCA.figuras.includes(pieza.src) ? 'Tamborilero' : 'Tu imagen')
const nuevoId = () => `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const esAbajo = (d: Diseno) => d.prenda === 'short' || esLargo(d)
const altoDe = (d: Diseno) => (esLargo(d) ? 104 : d.prenda === 'short' ? 50 : d.prenda === 'top' ? 59 : 73)
/** Centro razonable para una pieza nueva en cada cara. */
const lugar = (d: Diseno): { x: number; y: number } => esAbajo(d) ? { x: 13, y: esLargo(d) ? 78 : 20 } : { x: 0, y: d.prenda === 'top' ? 28 : 42 }

/** Primera altura donde la pieza nueva no pisa a otra (se toma cada pieza como un cuadrado de su medida). */
function alturaLibre(d: Diseno, cara: Cara, x: number, y: number, tam: number) {
  const vecinas = d.arte.filter((a) => a.cara === cara && Math.abs(a.x - x) < tam / 2 + a.tam / 2)
  const choca = (alto: number) => vecinas.some((a) => Math.abs(a.y - alto) < tam / 2 + (a.tipo === 'imagen' && a.src === MARCA.logotipo ? a.tam / 8 : a.tam / 2))
  const opciones = [y, ...Array.from({ length: 40 }, (_, i) => y + (i % 2 ? 1 : -1) * (Math.floor(i / 2) + 1) * 1.5)]
  return opciones.find((alto) => alto > 5 + tam / 2 && alto < altoDe(d) - 8 - tam / 2 && !choca(alto)) ?? y
}

function bajar(blob: Blob, nombre: string) {
  const enlace = document.createElement('a')
  enlace.href = URL.createObjectURL(blob)
  enlace.download = nombre
  enlace.click()
  setTimeout(() => URL.revokeObjectURL(enlace.href), 10_000)
}

/** Achica la imagen subida: 1600 px alcanzan para 27 cm a 150 dpi y el proyecto queda liviano. */
async function leerImagen(archivo: File) {
  const url = URL.createObjectURL(archivo)
  try {
    const imagen = new Image()
    imagen.src = url
    await imagen.decode()
    const w = imagen.naturalWidth || 1000, h = imagen.naturalHeight || 1000
    const k = Math.min(1, 1600 / Math.max(w, h))
    const lienzo = document.createElement('canvas')
    lienzo.width = Math.max(1, Math.round(w * k)); lienzo.height = Math.max(1, Math.round(h * k))
    lienzo.getContext('2d')!.drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
    return lienzo.toDataURL('image/png')
  } finally { URL.revokeObjectURL(url) }
}

function Paleta({ valor, onChange, etiqueta }: { valor: string; onChange: (color: string) => void; etiqueta: string }) {
  return (
    <div className="chi-paleta" role="group" aria-label={etiqueta}>
      {TINTES.map((color) => <button key={color} type="button" aria-label={color} aria-pressed={valor.toLowerCase() === color.toLowerCase()} style={{ background: color }} onClick={() => onChange(color)} />)}
      <label title="Otro color"><input type="color" value={valor} onChange={(e) => onChange(e.target.value)} aria-label={`${etiqueta}: otro color`} /></label>
    </div>
  )
}

type Pestana = 'colores' | 'tela' | 'dibujo' | 'logos' | 'descargar'

/** `libre`: puede personalizar porque dejó sus datos o administra. `armado`: diseño de un interesado, para abrirlo. */
export function Estudio({ producto, hermanas, taller, admin, libre, armado }: { producto: Producto; hermanas: Hermana[]; taller?: Taller; admin: boolean; libre: boolean; armado?: Diseno }) {
  const { slug } = producto
  const [variante, setVariante] = useState<number | null>(armado ? null : 0)
  const [diseno, setDiseno] = useState<Diseno>(armado ?? producto.variantes[0].diseno)
  const [historial, setHistorial] = useState<Diseno[]>([])
  const [pestana, setPestana] = useState<Pestana>('colores')
  const [parte, setParte] = useState<Parte>('cuerpo')
  const [elegida, setElegida] = useState<string | null>(null)
  const [vista, setVista] = useState<Vista | null>('tresCuartos')
  const [fondo, setFondo] = useState(FONDOS[0])
  const [girando, setGirando] = useState(false)
  const [estado, setEstado] = useState<'cargando' | 'lista' | 'error'>('cargando')
  const [aviso, setAviso] = useState('')
  const [pidiendo, setPidiendo] = useState(false)
  const pendiente = useRef<Diseno | null>(null) // el cambio que quiso hacer antes de dejar sus datos
  const puede = useRef(libre)
  const canvas = useRef<HTMLCanvasElement>(null)
  const escena = useRef<Escena | null>(null)
  const ultimo = useRef(diseno)
  const marcaCambio = useRef('')
  const numerosBorrados = useRef<Arte[]>([])
  const [original, setOriginal] = useState(diseno) // de dónde salió lo que se edita, para volver atrás una parte
  const apoyo = useRef<{ x: number; y: number; t: number } | null>(null)

  useEffect(() => {
    let viva = true
    import('@/lib/la-chilinga/escena').then(async ({ Escena }) => {
      if (!viva || !canvas.current) return
      const nueva = new Escena(canvas.current)
      nueva.mirar('tresCuartos', true)
      nueva.alSoltar = () => { setGirando(false); setVista(null) }
      escena.current = nueva
      if (await nueva.mostrar(ultimo.current)) setEstado('lista')
    }).catch(() => { if (viva) setEstado('error') })
    return () => { viva = false; escena.current?.cerrar(); escena.current = null }
  }, [])

  useEffect(() => {
    ultimo.current = diseno
    // Un cuadro de respiro: arrastrar un control deslizante no repinta la tela más de lo que se ve.
    const cuadro = requestAnimationFrame(() => { escena.current?.mostrar(diseno).then((ok) => { if (ok) setEstado('lista') }).catch(() => setEstado('error')) })
    return () => cancelAnimationFrame(cuadro)
  }, [diseno])

  // Lo que arma una visita queda junto a sus datos, para poder ofrecérselo.
  useEffect(() => {
    if (admin || variante !== null || !puede.current) return
    const espera = setTimeout(() => {
      let archivo = aArchivo(producto.nombre, diseno)
      if (archivo.length > 700_000) archivo = aArchivo(producto.nombre, { ...diseno, arte: diseno.arte.filter((a) => a.tipo !== 'imagen' || !a.src.startsWith('data:')) })
      const form = new FormData(); form.set('slug', slug); form.set('diseno', archivo)
      anotarInteres(form).catch(() => {}) // sin red: se vuelve a intentar con el próximo cambio
    }, 2000)
    return () => clearTimeout(espera)
  }, [admin, diseno, variante, producto.nombre, slug])

  /** `marca` agrupa cambios seguidos del mismo control en un solo paso de «Deshacer». */
  const cambiar = useCallback((siguiente: Diseno, marca = '', esVersion = false) => {
    if (!puede.current && !esVersion) { pendiente.current = siguiente; setPidiendo(true); return }
    if (!marca || marca !== marcaCambio.current) setHistorial((lista) => [...lista.slice(-49), ultimo.current])
    marcaCambio.current = marca
    setDiseno(siguiente)
    setVariante(null)
  }, [])
  function deshacer() {
    const previo = historial[historial.length - 1]
    if (!previo) return
    marcaCambio.current = ''
    setHistorial(historial.slice(0, -1)); setDiseno(previo); setVariante(null)
  }
  const mirar = (v: Vista) => { setVista(v); setGirando(false); escena.current?.mirar(v) }
  const pintarParte = (p: Parte, color: string) => cambiar({ ...diseno, colores: { ...diseno.colores, [p]: color } }, `color-${p}`)
  const editarPieza = (id: string, cambio: Partial<Arte>, marca: string) => cambiar({ ...diseno, arte: diseno.arte.map((a) => (a.id === id ? ({ ...a, ...cambio } as Arte) : a)) }, `${marca}-${id}`)
  function sumar(pieza: Record<string, unknown>, cara: Cara) {
    const base = ultimo.current // subir una imagen tarda: mientras tanto el diseño pudo cambiar
    const nueva = { ...lugar(base), ...pieza, cara, id: nuevoId() } as Arte
    nueva.y = alturaLibre(base, cara, nueva.x, nueva.y, nueva.tam)
    cambiar({ ...base, arte: [...base.arte, nueva] })
    setElegida(nueva.id); mirar(cara)
  }

  function soltarPuntero(evento: PointerEvent) {
    const inicio = apoyo.current
    apoyo.current = null
    if (!inicio || Math.hypot(evento.clientX - inicio.x, evento.clientY - inicio.y) > 6 || performance.now() - inicio.t > 600) return
    const tocada = escena.current?.parteEn(evento.clientX, evento.clientY)
    if (!tocada) return
    const partes = PARTES_DE[diseno.prenda]
    setParte(partes.includes(tocada) ? tocada : 'cuerpo'); setPestana('colores')
  }

  async function descargar(que: 'duo' | 'vista' | 'molde' | 'proyecto') {
    const archivo = `${slug}-${que}`
    setAviso('Preparando la descarga…')
    try {
      if (que === 'proyecto') bajar(new Blob([aArchivo(producto.nombre, diseno)], { type: 'application/json' }), `${archivo}.json`)
      else if (!escena.current) throw new Error('sin escena')
      else if (que === 'molde') bajar(await escena.current.moldePintado(), `${archivo}.png`)
      else bajar(await escena.current.foto(que === 'duo' ? ['frente', 'espalda'] : ['actual'], que === 'duo' ? '#F7F7F7' : null), `${archivo}.png`)
      setAviso('Listo. Buscala en tus descargas.')
    } catch { setAviso('No se pudo armar el archivo. Recargá la página y probá de nuevo.') }
  }

  async function subir(archivo: File | undefined) {
    if (!archivo) return
    if (archivo.size > 15_000_000) { setAviso('La imagen pesa más de 15 MB. Achicala y probá de nuevo.'); return }
    try { const src = await leerImagen(archivo); setAviso(''); sumar({ tipo: 'imagen', src, tam: 20 }, vista === 'espalda' ? 'espalda' : 'frente') } catch { setAviso('Ese archivo no es una imagen que el navegador pueda abrir. Usá PNG, JPG, WebP o SVG.') }
  }
  async function abrir(archivo: File | undefined) {
    if (!archivo) return
    const proyecto = archivo.size < 60_000_000 ? deArchivo(await archivo.text()) : null
    if (!proyecto) { setAviso('Ese archivo no es un proyecto de esta página.'); return }
    cambiar(proyecto.diseno); setOriginal(proyecto.diseno); setElegida(null); setParte('cuerpo'); setAviso('Proyecto abierto.')
  }

  const partes = PARTES_DE[diseno.prenda]
  const tela = telaDe(diseno), telaOriginal = telaDe(original).id
  const anchoMolde = Math.round(2 * (MOLDES[diseno.prenda].x1 - MOLDES[diseno.prenda].x0) * 10) / 10
  const pieza = diseno.arte.find((a) => a.id === elegida)
  const numeroPuesto = diseno.arte.find((a) => esNumero(a) && a.cara === 'espalda')
  const oscuro = luminancia(fondo) < 0.4

  function cambiarNumero(crudo: string) {
    const texto = crudo.replace(/\D/g, '').slice(0, 2)
    const numeros = diseno.arte.filter((a) => esNumero(a)).map((a) => a.id)
    if (!texto) { numerosBorrados.current = diseno.arte.filter((a) => numeros.includes(a.id)); cambiar({ ...diseno, arte: diseno.arte.filter((a) => !numeros.includes(a.id)) }, 'numero'); return }
    // Borrar para escribir otro no pierde el lugar, el tamaño ni el color de los números que había.
    if (!numeros.length && numerosBorrados.current.length) cambiar({ ...diseno, arte: [...diseno.arte, ...numerosBorrados.current.map((a) => ({ ...a, texto } as Arte))] }, 'numero')
    else if (numeroPuesto) cambiar({ ...diseno, arte: diseno.arte.map((a) => (numeros.includes(a.id) ? ({ ...a, texto } as Arte) : a)) }, 'numero')
    else cambiar({ ...diseno, arte: [...diseno.arte, { id: nuevoId(), tipo: 'texto', fuente: 'espalda', cara: 'espalda', texto, color: contraste(diseno), ...(esAbajo(diseno) ? { ...lugar(diseno), tam: 7 } : { x: 0, y: 34 - baja(diseno), tam: 24 }) }] }, 'numero')
    if (vista !== 'espalda') mirar('espalda')
  }

  return (
    <div className="chi-estudio">
      <div className={`chi-visor${oscuro ? ' chi-visor-oscuro' : ''}`} style={{ backgroundColor: fondo }}>
        <div className="chi-lienzo">
          <canvas ref={canvas} role="img" aria-label={`${producto.nombre} en 3D. Arrastrá para girarla y tocá una parte para cambiarle el color.`} style={{ opacity: estado === 'lista' ? 1 : 0 }}
            onPointerDown={(e) => { apoyo.current = { x: e.clientX, y: e.clientY, t: performance.now() } }} onPointerUp={soltarPuntero} />
        </div>
        {estado !== 'lista' && (
          <div className="chi-espera">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={fotoDe(producto, 'tres')} alt={producto.nombre} />
            <p role="status">{estado === 'error' ? 'Tu navegador no pudo mostrar el 3D. Activá la aceleración por hardware o probá con otro.' : 'Cosiendo la prenda…'}</p>
          </div>
        )}
        <div className="chi-vistas" role="group" aria-label="Vista">
          {VISTAS.map(([v, nombre]) => <button key={v} type="button" aria-pressed={vista === v} onClick={() => mirar(v)}>{nombre}</button>)}
          <button type="button" aria-pressed={girando} onClick={() => { if (escena.current) { escena.current.girar = !girando; setGirando(!girando); setVista(null) } }}>Girar</button>
        </div>
        <div className="chi-fondos" role="group" aria-label="Color de fondo">
          {FONDOS.map((color) => <button key={color} type="button" aria-label={`Fondo ${color}`} aria-pressed={fondo === color} style={{ background: color }} onClick={() => setFondo(color)} />)}
        </div>
      </div>

      <div className="chi-panel">
        <div className="chi-panel-cabeza">
          <h1>{producto.nombre}</h1>
          <p>{producto.descripcion}</p>
          <div className="chi-variantes" role="group" aria-label="Versiones">
            {producto.variantes.map((v, i) => <button key={v.nombre} type="button" aria-pressed={variante === i} onClick={() => { cambiar(v.diseno, '', true); setOriginal(v.diseno); setVariante(i); setElegida(null); setParte('cuerpo') }}><i style={{ background: v.diseno.colores.cuerpo }} />{v.nombre}</button>)}
            <button type="button" className="chi-deshacer" disabled={!historial.length} onClick={deshacer}>Deshacer</button>
          </div>
        </div>

        <Pedido producto={producto} version={variante === null ? null : producto.variantes[variante].nombre} />

        <div className="chi-pestanas" role="tablist" aria-label="Editar">
          {([['colores', 'Colores'], ['tela', 'Tela'], ['dibujo', 'Dibujo'], ['logos', 'Logos y número'], ['descargar', admin ? 'Descargar' : 'Detalles']] as [Pestana, string][]).map(([id, nombre]) => <button key={id} id={`pestana-${id}`} type="button" role="tab" aria-selected={pestana === id} aria-controls="chi-hoja" onClick={() => setPestana(id)}>{nombre}</button>)}
        </div>

        <div id="chi-hoja" role="tabpanel" aria-labelledby={`pestana-${pestana}`} className="chi-hoja">
          {pestana === 'colores' && <>
            <p className="chi-ayuda">Tocá una parte de la prenda, o elegila acá.</p>
            <div className="chi-partes" role="group" aria-label="Parte de la prenda">
              {partes.map((p) => <button key={p} type="button" aria-pressed={parte === p} onClick={() => setParte(p)}><i style={{ background: colorDe(diseno, p) }} />{p === 'cuello' && esAbajo(diseno) ? 'Cintura' : p === 'ribete' && diseno.prenda === 'musculosa' ? 'Vivo de sisas' : p === 'ribete' && esAbajo(diseno) ? 'Ruedo' : PARTES[p]}</button>)}
            </div>
            <Paleta etiqueta={PARTES[parte]} valor={colorDe(diseno, parte)} onChange={(color) => pintarParte(parte, color)} />
            {original.prenda === diseno.prenda && diseno.colores[parte] !== original.colores[parte] && <button type="button" className="chi-enlace" onClick={() => { const colores = { ...diseno.colores, [parte]: original.colores[parte] }; if (!original.colores[parte]) delete colores[parte]; cambiar({ ...diseno, colores }) }}>Volver al color original de esta parte</button>}
            {parte === 'mangas' && diseno.capas.some((c) => c.tipo === 'rayas' || c.tipo === 'bandasManga') && <p className="chi-ayuda">El dibujo tapa el color de las mangas. Elegí otro en «Dibujo».</p>}
          </>}

          {pestana === 'tela' && <>
            <div className="chi-dibujos" role="group" aria-label="Tela">
              {(TELAS_A_ELEGIR.includes(telaOriginal) ? TELAS_A_ELEGIR : [telaOriginal, ...TELAS_A_ELEGIR]).map((id) => <button key={id} type="button" aria-pressed={tela.id === id} onClick={() => cambiar({ ...diseno, tela: { ...diseno.tela, id } })}>{TELAS[id].nombre}</button>)}
            </div>
            {TELAS[tela.id].detalle && <p className="chi-ayuda">{TELAS[tela.id].detalle}</p>}
            <Deslizador nombre="Arrugas" unidad="%" min={0} max={200} paso={5} valor={Math.round(tela.arrugas * 100)} onChange={(v) => cambiar({ ...diseno, tela: { ...diseno.tela, id: tela.id, arrugas: v / 100 } }, 'arrugas')} />
          </>}

          {pestana === 'dibujo' && <>
            <div className="chi-dibujos">
              {DIBUJOS.filter((d) => !(d.soloArriba && esAbajo(diseno)) && !(d.soloMangas && !partes.includes('mangas'))).map((d) => {
                const capas = d.capas(diseno)
                return <button key={d.nombre} type="button" aria-pressed={JSON.stringify(capas) === JSON.stringify(diseno.capas)} onClick={() => cambiar({ ...diseno, capas })}>{d.nombre}</button>
              })}
            </div>
            {diseno.capas.map((c, i) => {
              const editar = (cambio: object, marca: string) => cambiar({ ...diseno, capas: diseno.capas.map((otra, k) => (k === i ? ({ ...otra, ...cambio } as Capa) : otra)) }, `capa-${i}-${marca}`)
              const colores = 'colores' in c ? c.colores : [c.color]
              return (
                <fieldset key={i} className="chi-capa">
                  <legend>{({ rayas: 'Franjas', banda: 'Banda', diagonal: 'Diagonal', mitades: 'Mitades', pecho: 'Pecho', hombros: 'Hombros', zigzag: 'Zigzag', cunas: 'Cuñas de hombro', bandasManga: 'Bloques de manga', cinta: 'Cinta lateral', ranglan: 'Ribete ranglan', curvas: 'Franjas curvas', tacos: 'Tacos al costado' })[c.tipo]}</legend>
                  <div className="chi-capa-colores">
                    {colores.map((color, k) => <input key={k} type="color" value={color} aria-label={`Color ${k + 1}`} onChange={(e) => editar('colores' in c ? { colores: c.colores.map((x, q) => (q === k ? e.target.value : x)) } : { color: e.target.value }, `color-${k}`)} />)}
                    {c.tipo === 'cinta' && c.fondo && <input type="color" value={c.fondo} aria-label="Fondo de la cinta" onChange={(e) => editar({ fondo: e.target.value }, 'fondo')} />}
                    <button type="button" className="chi-enlace" onClick={() => cambiar({ ...diseno, capas: diseno.capas.filter((_, k) => k !== i) })}>Quitar</button>
                  </div>
                  {'ancho' in c && <Deslizador nombre="Ancho" unidad="cm" min={1} max={20} paso={0.2} valor={c.ancho} onChange={(ancho) => editar({ ancho }, 'ancho')} />}
                  {'y' in c && c.y !== undefined && <Deslizador nombre="Altura" unidad="cm" min={5} max={altoDe(diseno)} paso={0.5} valor={c.y} onChange={(y) => editar({ y }, 'y')} />}
                  {c.tipo === 'diagonal' && <Deslizador nombre="Inclinación" unidad="°" min={-80} max={80} paso={1} valor={c.angulo} onChange={(angulo) => editar({ angulo }, 'angulo')} />}
                </fieldset>
              )
            })}
            <fieldset className="chi-capa">
              <legend>Trama de tamborileros</legend>
              <Deslizador nombre="Intensidad" unidad="%" min={0} max={60} paso={1} valor={Math.round((diseno.trama?.opacidad ?? 0) * 100)} onChange={(v) => cambiar({ ...diseno, trama: v ? { color: luminancia(diseno.colores.cuerpo) < 0.12 ? '#FFFFFF' : '#000000', paso: 8, motivo: 'tambores', ...diseno.trama, opacidad: v / 100 } : undefined }, 'trama')} />
            </fieldset>
          </>}

          {pestana === 'logos' && <>
            <label className="chi-numero">Número<input inputMode="numeric" value={numeroPuesto?.tipo === 'texto' ? numeroPuesto.texto : ''} placeholder="10" maxLength={2} onChange={(e) => cambiarNumero(e.target.value)} /></label>
            <form className="chi-nombre" onSubmit={(e) => { e.preventDefault(); const campo = e.currentTarget.elements.namedItem('texto') as HTMLInputElement; const texto = campo.value.trim().toUpperCase().slice(0, 24); if (texto) { sumar({ tipo: 'texto', texto, fuente: 'piojos', tam: 6, color: contraste(diseno), ...(!esAbajo(diseno) && { y: 60 - baja(diseno) }) }, 'espalda'); campo.value = '' } }}>
              <label>Nombre o texto<input name="texto" maxLength={24} placeholder="Tu nombre" autoComplete="off" /></label><button type="submit">Agregar</button>
            </form>
            <div className="chi-logos">
              {LOGOS.map((l) => <button key={l.src} type="button" title={l.nombre} aria-label={`Agregar ${l.nombre}`} onClick={() => sumar({ tipo: 'imagen', src: l.src, tam: esAbajo(diseno) ? Math.min(9, l.tam) : l.tam, ...(l.tinta && { color: contraste(diseno) }) }, vista === 'espalda' ? 'espalda' : 'frente')}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={l.src} alt="" /></button>)}
            </div>
            <label className="chi-subir">Subir tu imagen<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(e) => { void subir(e.target.files?.[0]); e.target.value = '' }} /></label>
            {diseno.arte.length > 0 && <ul className="chi-piezas" aria-label="En la prenda">
              {diseno.arte.map((a) => <li key={a.id}><button type="button" aria-pressed={elegida === a.id} onClick={() => { setElegida(elegida === a.id ? null : a.id); mirar(a.cara) }}><span>{nombreDe(a)}</span><small>{a.cara === 'frente' ? 'Frente' : 'Espalda'}, {a.tam.toLocaleString('es-AR')} cm</small></button>
                {pieza?.id === a.id && <div className="chi-pieza">
                  {a.tipo === 'texto' && <div className="chi-letras" role="group" aria-label="Letra">{LETRAS.filter((l) => l.fuente !== 'espalda' || esNumero(a)).map((l) => <button key={l.fuente} type="button" data-letra={l.fuente} aria-pressed={a.fuente === l.fuente} onClick={() => editarPieza(a.id, { fuente: l.fuente }, '')}>{esNumero(a) ? a.texto : l.nombre}</button>)}</div>}
                  {(a.tipo === 'texto' || a.color) && <Paleta etiqueta="Color" valor={a.color!} onChange={(color) => editarPieza(a.id, { color }, 'color')} />}
                  <Deslizador nombre={a.tipo === 'texto' ? 'Alto' : 'Ancho'} unidad="cm" min={1} max={45} paso={0.5} valor={a.tam} onChange={(tam) => editarPieza(a.id, { tam }, 'tam')} />
                  <Deslizador nombre="Al costado" unidad="cm" min={-60} max={60} paso={0.5} valor={a.x} onChange={(x) => editarPieza(a.id, { x }, 'x')} />
                  <Deslizador nombre="Altura" unidad="cm" min={0} max={altoDe(diseno)} paso={0.5} valor={a.y} onChange={(y) => editarPieza(a.id, { y }, 'y')} />
                  <Deslizador nombre="Giro" unidad="°" min={-180} max={180} paso={1} valor={a.giro ?? 0} onChange={(giro) => editarPieza(a.id, { giro }, 'giro')} />
                  <button type="button" className="chi-enlace" onClick={() => { const cara: Cara = a.cara === 'frente' ? 'espalda' : 'frente'; editarPieza(a.id, { cara }, ''); mirar(cara) }}>Pasar {a.cara === 'frente' ? 'a la espalda' : 'al frente'}</button>
                  <button type="button" className="chi-enlace" onClick={() => { cambiar({ ...diseno, arte: diseno.arte.filter((x) => x.id !== a.id) }); setElegida(null) }}>Quitar</button>
                </div>}
              </li>)}
            </ul>}
          </>}

          {pestana === 'descargar' && <>
            {admin && <><div className="chi-descargas">
              <button type="button" onClick={() => descargar('duo')}><strong>Foto de catálogo</strong><span>Frente y espalda, PNG</span></button>
              <button type="button" onClick={() => descargar('vista')}><strong>Esta vista</strong><span>PNG con fondo transparente</span></button>
              <button type="button" onClick={() => descargar('molde')}><strong>Molde pintado</strong><span>Frente y espalda, para el taller. A {anchoMolde.toLocaleString('es-AR')} cm de ancho queda a escala real</span></button>
              <button type="button" onClick={() => descargar('proyecto')}><strong>Proyecto</strong><span>Para seguir editando otro día</span></button>
            </div>
            <label className="chi-subir">Abrir un proyecto<input type="file" accept="application/json,.json" onChange={(e) => { void abrir(e.target.files?.[0]); e.target.value = '' }} /></label></>}
            <dl className="chi-datos"><dt>Prenda</dt><dd>{PRENDAS[diseno.prenda]}</dd>{tela.id === telaOriginal ? <><dt>Tela sugerida</dt><dd>{producto.tela}</dd></> : <><dt>Tela elegida</dt><dd>{TELAS[tela.id].nombre}</dd></>}<dt>Técnica</dt><dd>{producto.tecnica}</dd></dl>
            {taller && <details className="chi-ficha"><summary>Cómo se hace</summary>
              <dl className="chi-datos">
                {taller.hechura.map(([que, como]) => <Fragment key={que}><dt>{que}</dt><dd>{como}</dd></Fragment>)}
                <dt>Complejidad</dt><dd>{taller.complejidad}, de costo {taller.costo}</dd>
                <dt>Producción</dt><dd>{taller.produccion}</dd>
                <dt>Más simple</dt><dd>{taller.simple}</dd>
              </dl>
            </details>}
          </>}
          <p role="status" className="chi-aviso">{aviso}</p>
        </div>
      </div>

      <Otras prendas={hermanas} />
      {pidiendo && <DialogoDatos alCerrar={() => { setPidiendo(false); pendiente.current = null }} alListo={() => { puede.current = true; if (pendiente.current) cambiar(pendiente.current) }} />}
    </div>
  )
}

function Deslizador({ nombre, unidad, min, max, paso, valor, onChange }: { nombre: string; unidad: string; min: number; max: number; paso: number; valor: number; onChange: (valor: number) => void }) {
  return <label className="chi-deslizador"><span>{nombre}</span><input type="range" min={min} max={max} step={paso} value={valor} onChange={(e) => onChange(Number(e.target.value))} /><output>{valor.toLocaleString('es-AR', { maximumFractionDigits: 1 })} {unidad}</output></label>
}
