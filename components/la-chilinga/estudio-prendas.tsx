'use client'

import { useEffect, useRef, useState } from 'react'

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
 */
export function EstudioPrendas() {
  const marco = useRef<HTMLIFrameElement>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    const base = abrirBase()
    let cola = Promise.resolve()
    const recibir = (e: MessageEvent) => {
      const destino = marco.current?.contentWindow
      if (!destino || e.source !== destino) return
      const fallo = (causa: unknown) => { console.error(causa); setError(true); destino.postMessage({ t: 'estudio:error' }, '*') }
      if (e.data?.t === 'estudio:listo') {
        base.then(leer).then((d) => destino.postMessage({ t: 'estudio:abrir', ...d }, '*'))
          .catch((causa) => { fallo(causa); destino.postMessage({ t: 'estudio:abrir' }, '*') })
      } else if (e.data?.t === 'estudio:guardar' && Array.isArray(e.data.vivos) && Array.isArray(e.data.nuevos)) {
        cola = cola.then(async () => escribir(await base, e.data)).then(() => setError(false), fallo)
      }
    }
    addEventListener('message', recibir)
    if (marco.current) marco.current.src = '/la-chilinga/herramientas/estudio.html'
    return () => { removeEventListener('message', recibir); base.then((db) => db.close(), () => {}) }
  }, [])

  return (
    <>
      {error && <p role="alert" className="chi-aviso">El navegador no está guardando los cambios (puede ser una ventana privada o falta de espacio). Antes de cerrar, usá Exportar y Guardar proyecto.</p>}
      <iframe ref={marco} title="Estudio de indumentaria" className="chi-marco" allow="clipboard-write *" />
    </>
  )
}
