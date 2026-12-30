'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { GRUPOS, fotoDe, type Producto } from '@/lib/la-chilinga/coleccion'
import { pesos } from '@/lib/la-chilinga/venta'

export type EnCatalogo = Pick<Producto, 'slug' | 'version' | 'nombre' | 'hecha' | 'precio'> & { grupo: string; detalle: string; muestras: { nombre: string; fondo: string }[] }
const HECHAS = 'Ya hechas'

export function Catalogo({ prendas }: { prendas: EnCatalogo[] }) {
  const [grupo, setGrupo] = useState<string | null>(null)
  const filtros = [null, HECHAS, ...GRUPOS.map((g) => g.nombre)].filter((f) => !f || prendas.some((p) => (f === HECHAS ? p.hecha : p.grupo === f)))
  const visibles = prendas.filter((p) => !grupo || (grupo === HECHAS ? p.hecha : p.grupo === grupo))
  return (
    <section id="coleccion" className="chi-catalogo" aria-labelledby="titulo-coleccion">
      <div className="chi-catalogo-cabeza">
        <h2 id="titulo-coleccion">Colección</h2>
        {prendas.length > 0 && <div role="group" aria-label="Filtrar por tipo de prenda">
          {filtros.map((nombre) => <button key={nombre ?? 'todo'} type="button" aria-pressed={grupo === nombre} onClick={() => setGrupo(nombre)}>{nombre ?? 'Todo'}</button>)}
        </div>}
      </div>
      {!prendas.length && <p className="chi-vacio">Estamos preparando la colección. Muy pronto vas a ver acá las primeras prendas.</p>}
      <ul className="chi-grilla">
        {visibles.map((p) => (
          <li key={p.slug}>
            <Link href={`/la-chilinga/${p.slug}`}>
              <span className="chi-foto">
                <Image src={fotoDe(p, 'tres')} alt={p.nombre} width={800} height={920} loading="lazy" />
                <Image src={fotoDe(p, 'espalda')} alt="" width={800} height={920} loading="lazy" className="chi-foto-atras" />
              </span>
              <strong>{p.nombre}</strong>
              {(p.hecha || !!p.precio) && <span className="chi-ficha-precio">{p.precio ? pesos(p.precio) : 'Precio a consultar'}</span>}
              <span className="chi-ficha-linea">{p.detalle}</span>
              {p.muestras.length > 1 && <span className="chi-muestras" aria-label={`Colores: ${p.muestras.map((v) => v.nombre).join(', ')}`} role="img">{p.muestras.map((v) => <i key={v.nombre} style={{ background: v.fondo }} />)}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
