'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'

export type ParaRevisar = { slug: string; nombre: string; foto: string; hecha: boolean; producto?: string }

/** Muestra qué quedaría a la vista, con las que están a la venta ya marcadas, para corregirlo antes de ocultar. */
export function SoloALaVenta({ prendas, alOcultar, alCerrar }: { prendas: ParaRevisar[]; alOcultar: (slugs: string[]) => void; alCerrar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const [quedan, setQuedan] = useState(() => new Set(prendas.filter((p) => p.hecha || p.producto).map((p) => p.slug)))
  const ocultar = prendas.filter((p) => !quedan.has(p.slug)).map((p) => p.slug)
  useEffect(() => { dialogo.current?.showModal() }, [])

  const cambiar = (slug: string) => { const nuevo = new Set(quedan); if (!nuevo.delete(slug)) nuevo.add(slug); setQuedan(nuevo) }
  const confirmar = (e: FormEvent) => { e.preventDefault(); alOcultar(ocultar); dialogo.current?.close() }

  return (
    <dialog ref={dialogo} className="chi-dialogo chi-dialogo-venta" aria-labelledby="titulo-venta" onClose={alCerrar}>
      <header><h2 id="titulo-venta">¿Cuáles están a la venta?</h2><button type="button" className="chi-boton-claro" onClick={() => dialogo.current?.close()}>Cancelar</button></header>
      <form className="chi-dialogo-lado" onSubmit={confirmar}>
        <p>Marcamos las que ya se fabrican y las que coinciden por nombre con tu catálogo de A Medias No. Corregí lo que haga falta: las que queden sin marcar se ocultan de la página, sin borrarse.</p>
        <ul className="chi-revisar">
          {prendas.map((p) => (
            <li key={p.slug}><label>
              <input type="checkbox" checked={quedan.has(p.slug)} onChange={() => cambiar(p.slug)} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.foto} alt="" width={800} height={920} loading="lazy" />
              <span><strong>{p.nombre}</strong><small>{[p.hecha && 'Ya se fabrica', p.producto && `En tu catálogo: ${p.producto}`].filter(Boolean).join('. ') || 'Propuesta'}</small></span>
            </label></li>
          ))}
        </ul>
        <div className="chi-dialogo-pie">
          {!quedan.size && <p className="chi-error" role="alert">Dejá marcada al menos una: si no, la colección queda vacía.</p>}
          <button className="chi-boton" disabled={!ocultar.length || !quedan.size}>{ocultar.length ? `Ocultar ${ocultar.length} y dejar ${quedan.size}` : 'No hay nada para ocultar'}</button>
        </div>
      </form>
    </dialog>
  )
}
