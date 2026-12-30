'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import { mostrarFicha, ordenarFichas } from '@/app/actions/showcase'
import { pesos } from '@/lib/la-chilinga/venta'
import type { Result } from '@/lib/session'

type Fila = { slug: string; nombre: string; precio: number | null; foto: string; visible: boolean; hecha: boolean; delEstudio: boolean }

export function PanelPrendas({ prendas }: { prendas: Fila[] }) {
  const [lista, setLista] = useState(prendas)
  const [aviso, setAviso] = useState<{ texto: string; error?: boolean } | null>(null)
  const cola = useRef(Promise.resolve())

  /** Guarda de a una, en el orden en que se tocó: el último cambio es el que queda. */
  function guardar(accion: () => Promise<Result<void>>, listo: string) {
    setAviso({ texto: 'Guardando…' })
    cola.current = cola.current.then(accion).then((r) => setAviso(r.ok ? { texto: listo } : { texto: r.error, error: true }), () => setAviso({ texto: 'No hay conexión. Recargá la página para ver qué quedó guardado.', error: true }))
  }
  function mover(i: number, a: number) {
    const nueva = [...lista], [p] = nueva.splice(i, 1)
    nueva.splice(a, 0, p)
    setLista(nueva)
    guardar(() => ordenarFichas(nueva.map((x) => x.slug)), `«${p.nombre}» quedó en el lugar ${a + 1}.`)
  }
  function alternar(p: Fila) {
    setLista(lista.map((x) => (x.slug === p.slug ? { ...x, visible: !p.visible } : x)))
    guardar(() => mostrarFicha(p.slug, !p.visible), p.visible ? `«${p.nombre}» ya no se ve en la página.` : `«${p.nombre}» está a la vista.`)
  }

  return (
    <>
      <ul className="chi-filas">
        {lista.map((p, i) => (
          <li key={p.slug} data-oculta={!p.visible || undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.foto} alt="" width={800} height={920} loading="lazy" />
            <div className="chi-fila-datos">
              <Link href={`/la-chilinga/${p.slug}`}>{p.nombre}</Link>
              <span>{p.precio ? pesos(p.precio) : 'Precio a consultar'}</span>
              <small>{p.hecha ? 'Ya se fabrica' : 'Propuesta'}{p.delEstudio && ', hecha en el estudio'}{!p.visible && '. Oculta'}</small>
            </div>
            <div className="chi-fila-acciones">
              <Link className="chi-boton-claro" href={`/la-chilinga/editar/${p.slug}`} aria-label={`Editar ${p.nombre}`}>Editar</Link>
              <button type="button" className="chi-boton-claro" aria-label={`${p.visible ? 'Ocultar' : 'Mostrar'} ${p.nombre}`} onClick={() => alternar(p)}>{p.visible ? 'Ocultar' : 'Mostrar'}</button>
              <button type="button" className="chi-boton-claro" disabled={i === 0} aria-label={`Poner ${p.nombre} primera`} onClick={() => mover(i, 0)}>Primera</button>
              <button type="button" className="chi-boton-claro" disabled={i === 0} aria-label={`Subir ${p.nombre}`} title="Subir" onClick={() => mover(i, i - 1)}>↑</button>
              <button type="button" className="chi-boton-claro" disabled={i === lista.length - 1} aria-label={`Bajar ${p.nombre}`} title="Bajar" onClick={() => mover(i, i + 1)}>↓</button>
            </div>
          </li>
        ))}
      </ul>
      <p className="chi-avisador" role={aviso?.error ? 'alert' : 'status'} data-error={aviso?.error || undefined}>{aviso?.texto}</p>
    </>
  )
}
