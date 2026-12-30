'use client'

import Link from 'next/link'
import { useState } from 'react'
import { borrarContacto, marcarContacto } from '@/app/actions/contactos'
import type { Result } from '@/lib/session'
import { whatsappUrl } from '@/lib/whatsapp'

type Interes = { slug: string; titulo: string; foto: boolean; v: number }
type Contacto = { id: string; nombre: string; telefono: string; email: string | null; contactado: boolean; fecha: string; intereses: Interes[] }

export function PanelInteresados({ contactos }: { contactos: Contacto[] }) {
  const [lista, setLista] = useState(contactos)
  const [aviso, setAviso] = useState<{ texto: string; error?: boolean } | null>(null)
  async function hacer(accion: () => Promise<Result<void>>, nueva: Contacto[], listo: string) {
    const r = await accion().catch(() => ({ ok: false as const, error: 'No hay conexión. Probá de nuevo.' }))
    if (r.ok) setLista(nueva)
    setAviso(r.ok ? { texto: listo } : { texto: r.error, error: true })
  }
  if (!lista.length) return <p className="chi-vacio">Todavía nadie dejó sus datos. Van a aparecer acá cuando alguien empiece a personalizar una prenda.</p>
  return (
    <>
      <ul className="chi-filas chi-interesados">
        {lista.map((c) => {
          const que = c.intereses.map((i) => i.titulo).join(', ')
          return (
            <li key={c.id}>
              <div className="chi-fila-datos">
                <strong>{c.nombre}</strong>
                <span>{c.telefono}{c.email && <>, <a href={`mailto:${c.email}`}>{c.email}</a></>}</span>
                <small>{c.fecha}{c.contactado && '. Ya le escribiste'}</small>
              </div>
              <div className="chi-armados">
                {c.intereses.length ? c.intereses.map((i) => (i.foto
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <a key={i.slug} href={`/la-chilinga/interesados/${c.id}?v=${i.v}`} target="_blank" rel="noopener noreferrer"><img src={`/la-chilinga/interesados/${c.id}?v=${i.v}`} alt="" loading="lazy" />{i.titulo}, en el estudio</a>
                  : <Link key={i.slug} href={`/la-chilinga/${i.slug}?interes=${c.id}`}>Ver su {i.titulo} en 3D</Link>)) : <span>Todavía no armó nada</span>}
              </div>
              <div className="chi-fila-acciones">
                <a className="chi-boton-claro" target="_blank" rel="noopener noreferrer" href={whatsappUrl(c.telefono, `Hola ${c.nombre}, te escribo de A Medias No.${que ? ` Vimos lo que armaste en la página (${que}). ¿Te la hacemos?` : ' Vimos que te interesó personalizar una prenda. ¿Te ayudamos?'}`) ?? undefined}>WhatsApp</a>
                <button type="button" className="chi-boton-claro" onClick={() => hacer(() => marcarContacto(c.id, !c.contactado), lista.map((x) => (x.id === c.id ? { ...x, contactado: !c.contactado } : x)), c.contactado ? `${c.nombre} quedó sin contactar.` : `Anotado: ya le escribiste a ${c.nombre}.`)}>{c.contactado ? 'Marcar sin contactar' : 'Marcar contactado'}</button>
                <button type="button" className="chi-boton-claro chi-peligro" aria-label={`Borrar a ${c.nombre}`} onClick={() => { if (window.confirm(`¿Borrar a ${c.nombre}? Se borran sus datos y lo que armó, y no se puede deshacer.`)) void hacer(() => borrarContacto(c.id), lista.filter((x) => x.id !== c.id), `Se borraron los datos de ${c.nombre}.`) }}>Borrar</button>
              </div>
            </li>
          )
        })}
      </ul>
      <p className="chi-avisador" role={aviso?.error ? 'alert' : 'status'} data-error={aviso?.error || undefined}>{aviso?.texto}</p>
    </>
  )
}
