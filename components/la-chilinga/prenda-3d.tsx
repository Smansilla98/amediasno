'use client'

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { CamposDeFicha } from '@/components/la-chilinga/campos-ficha'
import { Visor } from '@/components/la-chilinga/visor'
import type { CamposFicha } from '@/lib/la-chilinga/ficha'
import type { Escena } from '@/lib/la-chilinga/escena'
import { conNombres, disenoDelEstudio, type DelEstudio } from '@/lib/la-chilinga/proyecto'
import { pedir } from '@/lib/la-chilinga/venta'

/** Lo que manda el estudio al tocar «Ver en 3D» o «Publicar». */
export type Prenda3D = DelEstudio & { publicar: boolean; nombre: string; tipo: string; grupo: string; tela: string; tecnica: string; tabla: string; imagenes: Record<string, Uint8Array<ArrayBuffer>>; proyecto: string }
export type Editada = { slug: string; campos: CamposFicha }

const FONDO = '#F7F7F7'
const nombreArchivo = (n: string) => n.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase().replace(/^-|-$/g, '') || 'prenda'

export function DialogoPrenda({ prenda, admin, editada, porDefecto, alCerrar, alPublicar }: { prenda: Prenda3D; admin: boolean; editada: Editada | null; porDefecto: 'nueva' | 'editada'; alCerrar: () => void; alPublicar: (e: Editada) => void }) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const datos = useMemo(() => conNombres(prenda), [prenda])
  const [urls, setUrls] = useState<Record<string, string> | null>(null)
  const [modelo, setModelo] = useState<'molde' | 'silueta'>(prenda.molde ? 'molde' : 'silueta')
  const [escena, setEscena] = useState<Escena | null>(null)
  const [destino, setDestino] = useState(editada ? porDefecto : 'nueva')
  const nuevos: CamposFicha = { nombre: prenda.nombre, descripcion: '', precio: null, nota: '', tabla: prenda.tabla, grupo: prenda.grupo, tela: prenda.tela, tecnica: prenda.tecnica, hecha: false, visible: true }
  const [campos, setCampos] = useState<CamposFicha>(editada && porDefecto === 'editada' ? editada.campos : nuevos)
  const [estado, setEstado] = useState<{ paso: 'editar' | 'subiendo' | 'lista'; error?: string; slug?: string }>({ paso: 'editar' })
  const formulario = admin && prenda.publicar

  useEffect(() => {
    const armadas = Object.fromEntries(Object.entries(prenda.imagenes).map(([n, b]) => [n, URL.createObjectURL(new Blob([b], { type: 'image/webp' }))]))
    setUrls(armadas)
    return () => Object.values(armadas).forEach(URL.revokeObjectURL)
  }, [prenda])
  useEffect(() => { const d = dialogo.current; d?.showModal(); return () => d?.close() }, [])

  const diseno = useMemo(() => urls && disenoDelEstudio(datos, modelo, (n) => (typeof n === 'string' && Object.hasOwn(urls, n) ? urls[n] : undefined)), [datos, modelo, urls])

  async function bajarFoto() {
    if (!escena) return
    const enlace = document.createElement('a')
    enlace.href = URL.createObjectURL(await escena.foto(['frente', 'espalda'], FONDO)); enlace.download = `${nombreArchivo(prenda.nombre)}-3d.png`; enlace.click()
    setTimeout(() => URL.revokeObjectURL(enlace.href), 10_000)
  }

  async function publicar(evento: FormEvent) {
    evento.preventDefault()
    if (!escena) return
    setEstado({ paso: 'subiendo' })
    try {
      const form = new FormData()
      form.set('datos', JSON.stringify({ ...(destino === 'editada' && editada && { slug: editada.slug }), diseno: { ...datos, tipo: prenda.tipo, modelo }, ficha: campos }))
      for (const [nombre, vista] of [['tres', 'tresCuartos'], ['frente', 'frente'], ['espalda', 'espalda']] as const) form.set(nombre, await escena.foto([vista], FONDO, { alto: 920, ancho: 800, tipo: 'image/webp' }))
      for (const [nombre, bytes] of Object.entries(prenda.imagenes)) form.set(nombre, new Blob([bytes], { type: 'image/webp' }))
      form.set('proyecto', new Blob([prenda.proyecto], { type: 'application/json' }))
      const respuesta = await fetch('/la-chilinga/publicar', { method: 'POST', body: form })
      const dato = await respuesta.json().catch(() => ({})) as { slug?: string; error?: string }
      if (!respuesta.ok || !dato.slug) { setEstado({ paso: 'editar', error: dato.error ?? 'No se pudo publicar. Probá de nuevo en un momento.' }); return }
      setEstado({ paso: 'lista', slug: dato.slug })
      alPublicar({ slug: dato.slug, campos })
    } catch { setEstado({ paso: 'editar', error: 'No hay conexión con el servidor. Tu diseño sigue en el estudio: probá de nuevo.' }) }
  }

  return (
    <dialog ref={dialogo} className="chi-dialogo" aria-labelledby="titulo-3d" onCancel={(e) => { if (estado.paso === 'subiendo') e.preventDefault() }} onClose={alCerrar}>
      <header><h2 id="titulo-3d">{estado.paso === 'lista' ? 'Publicada' : formulario ? 'Publicar en la colección' : prenda.nombre}</h2><button type="button" className="chi-boton-claro" disabled={estado.paso === 'subiendo'} onClick={() => dialogo.current?.close()}>Cerrar</button></header>
      <div className="chi-dialogo-cuerpo">
        <div className="chi-dialogo-3d">
          {diseno && <Visor diseno={diseno} nombre={prenda.nombre} alMostrar={setEscena} />}
          {prenda.molde && estado.paso === 'editar' && <fieldset className="chi-opciones"><legend>Modelo 3D</legend>
            <label><input type="radio" name="modelo" checked={modelo === 'molde'} onChange={() => { setEscena(null); setModelo('molde') }} />Prenda cosida</label>
            <label><input type="radio" name="modelo" checked={modelo === 'silueta'} onChange={() => { setEscena(null); setModelo('silueta') }} />Silueta del dibujo</label>
          </fieldset>}
        </div>
        {estado.paso === 'lista' ? <div className="chi-dialogo-lado" role="status">
          <p><strong>{campos.nombre}</strong> {campos.visible ? 'ya está en la colección.' : 'quedó guardada, oculta para las visitas.'}</p>
          <a className="chi-boton" href={`/la-chilinga/${estado.slug}`}>Ver la prenda</a>
          <a className="chi-boton-claro" href="/la-chilinga/editar">Administrar prendas</a>
          <button type="button" className="chi-boton-claro" onClick={() => dialogo.current?.close()}>Seguir en el estudio</button>
        </div> : formulario ? <form className="chi-dialogo-lado" onSubmit={publicar}>
          {editada && <fieldset className="chi-opciones"><legend>Qué hacer</legend>
            <label><input type="radio" name="destino" checked={destino === 'editada'} onChange={() => { setDestino('editada'); setCampos(editada.campos) }} />Reemplazar «{editada.campos.nombre}»</label>
            <label><input type="radio" name="destino" checked={destino === 'nueva'} onChange={() => { setDestino('nueva'); setCampos(nuevos) }} />Publicar como nueva</label>
          </fieldset>}
          <CamposDeFicha valor={campos} onChange={setCampos} />
          <div className="chi-dialogo-pie">
            {estado.error && <p role="alert" className="chi-error">{estado.error}</p>}
            <button className="chi-boton" disabled={!escena || estado.paso === 'subiendo'}>{estado.paso === 'subiendo' ? 'Publicando…' : destino === 'editada' ? 'Guardar los cambios' : 'Publicar'}</button>
          </div>
        </form> : <div className="chi-dialogo-lado">
          <dl className="chi-datos"><dt>Prenda</dt><dd>{prenda.tipo}</dd><dt>Tela</dt><dd>{prenda.tela}</dd><dt>Técnica</dt><dd>{prenda.tecnica}</dd></dl>
          <button type="button" className="chi-boton" disabled={!escena} onClick={bajarFoto}>Descargar foto</button>
          <a className="chi-boton-claro" target="_blank" rel="noopener noreferrer" href={pedir(`Armé una prenda en el estudio y quiero consultar: ${prenda.nombre} (${prenda.tipo}). Te mando la foto.`)}>Consultar por WhatsApp</a>
        </div>}
      </div>
    </dialog>
  )
}
