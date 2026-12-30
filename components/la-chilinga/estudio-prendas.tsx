'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { anotarInteres } from '@/app/actions/contactos'
import { DialogoPrenda, type Editada, type Prenda3D } from '@/components/la-chilinga/prenda-3d'

type Archivo = { id: string; n: string; data: string }
type Guardar = { t: 'estudio:guardar'; doc: unknown; vivos: string[]; nuevos: Archivo[] }

const pedir = <T,>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })

const abrirBase = () => {
  const r = indexedDB.open('chilinga-estudio', 1)
  r.onupgradeneeded = () => { r.result.createObjectStore('proyecto'); r.result.createObjectStore('archivos', { keyPath: 'id' }) }
  return pedir(r)
}

async function leer(db: IDBDatabase) {
  const tx = db.transaction(['proyecto', 'archivos'])
  const [doc, archivos] = await Promise.all([pedir(tx.objectStore('proyecto').get('actual')), pedir<Archivo[]>(tx.objectStore('archivos').getAll())])
  return { doc, archivos }
}

function escribir(db: IDBDatabase, { doc, vivos, nuevos }: Guardar) {
  return new Promise<void>((ok, no) => {
    const tx = db.transaction(['proyecto', 'archivos'], 'readwrite')
    const archivos = tx.objectStore('archivos')
    tx.objectStore('proyecto').put(doc, 'actual')
    for (const a of nuevos) archivos.put(a)
    // Lo que se borró de la biblioteca también se borra del navegador.
    const claves = archivos.getAllKeys()
    claves.onsuccess = () => { for (const k of claves.result) if (!vivos.includes(String(k))) archivos.delete(k) }
    tx.oncomplete = () => ok()
    tx.onabort = tx.onerror = () => no(tx.error)
  })
}

/**
 * El estudio corre en un iframe aislado (sin acceso a cookies ni almacenamiento de este dominio) porque abre archivos
 * de terceros. Por eso el guardado lo hace esta página: recibe el proyecto por mensaje y lo deja en IndexedDB.
 * Con `editada` se abre el diseño de una prenda publicada, y lo que había guardado en el navegador no se toca.
 */
export function EstudioPrendas({ admin, editada: inicial }: { admin: boolean; editada: Editada | null }) {
  const router = useRouter()
  const marco = useRef<HTMLIFrameElement>(null)
  const [error, setError] = useState(false)
  const [prenda, setPrenda] = useState<Prenda3D | null>(null)
  const [editada, setEditada] = useState(inicial)
  const [sinDiseno, setSinDiseno] = useState(false)
  const slugInicial = inicial?.slug

  useEffect(() => {
    const base = abrirBase()
    let cola = Promise.resolve()
    const recibir = (e: MessageEvent) => {
      const destino = marco.current?.contentWindow
      if (!destino || e.source !== destino) return
      const fallo = (causa: unknown) => { console.error(causa); setError(true); destino.postMessage({ t: 'estudio:error' }, '*') }
      if (e.data?.t === 'estudio:interes') {
        if (admin || !(e.data.foto instanceof ArrayBuffer)) return
        const form = new FormData(); form.set('slug', 'estudio'); form.set('titulo', String(e.data.nombre)); form.set('foto', new Blob([e.data.foto], { type: 'image/jpeg' }), 'foto.jpg')
        anotarInteres(form).catch(() => {}); return
      }
      if (e.data?.t === 'estudio:3d') { if (e.data.dibujo && e.data.imagenes) setPrenda(e.data as Prenda3D); return }
      if (e.data?.t === 'estudio:listo') {
        destino.postMessage({ t: 'estudio:rol', admin }, '*')
        if (slugInicial) {
          destino.postMessage({ t: 'estudio:abrir' }, '*')
          fetch(`/la-chilinga/publicadas/${slugInicial}/proyecto`).then((r) => (r.ok ? r.text() : Promise.reject(new Error(`proyecto ${r.status}`))))
            .then((proyecto) => destino.postMessage({ t: 'estudio:cargar', proyecto }, '*')).catch((causa) => { console.error(causa); setSinDiseno(true) })
          return
        }
        base.then(leer).then((d) => destino.postMessage({ t: 'estudio:abrir', ...d }, '*'))
          .catch((causa) => { fallo(causa); destino.postMessage({ t: 'estudio:abrir' }, '*') })
      } else if (!slugInicial && e.data?.t === 'estudio:guardar' && Array.isArray(e.data.vivos) && Array.isArray(e.data.nuevos)) {
        cola = cola.then(async () => escribir(await base, e.data)).then(() => setError(false), fallo)
      }
    }
    addEventListener('message', recibir)
    if (marco.current) marco.current.src = '/la-chilinga/herramientas/estudio.html'
    return () => { removeEventListener('message', recibir); base.then((db) => db.close(), () => {}) }
  }, [admin, slugInicial])

  return (
    <>
      {error && <p role="alert" className="chi-aviso">El navegador no está guardando los cambios (puede ser una ventana privada o falta de espacio). {admin ? 'Antes de cerrar, usá Exportar y Guardar proyecto.' : 'Si cerrás esta página, tu diseño no va a estar cuando vuelvas.'}</p>}
      {inicial && <p className="chi-aviso" role={sinDiseno ? 'alert' : undefined}>{sinDiseno ? `No se pudo abrir el diseño de «${inicial.campos.nombre}». Recargá la página.` : <>Estás editando «{inicial.campos.nombre}». Los cambios se guardan cuando tocás Publicar.</>}</p>}
      <iframe ref={marco} title="Estudio de indumentaria" className="chi-marco" allow="clipboard-write *" />
      {prenda && <DialogoPrenda prenda={prenda} admin={admin} editada={editada} porDefecto={slugInicial && editada?.slug === slugInicial ? 'editada' : 'nueva'} alCerrar={() => setPrenda(null)} alPublicar={(e) => { setEditada(e); router.refresh() }} />}
    </>
  )
}
