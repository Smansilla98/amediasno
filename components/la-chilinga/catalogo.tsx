'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { COLECCION } from '@/lib/la-chilinga/coleccion'
import { LINEAS, pesos } from '@/lib/la-chilinga/venta'
import { PRENDAS, type PrendaId } from '@/lib/la-chilinga/tipos'

const GRUPOS: { nombre: string; prendas: PrendaId[] }[] = [
  { nombre: 'Camisetas', prendas: ['camiseta', 'musculosa', 'top'] },
  { nombre: 'Buzos', prendas: ['buzo', 'hoodie'] },
  { nombre: 'Camperas', prendas: ['campera', 'impermeable'] },
  { nombre: 'Shorts y pantalones', prendas: ['short', 'pantalon', 'recto'] },
]

const precioDe = (slug: string) => { const precio = LINEAS.find((l) => l.slug === slug)?.precio; return precio ? pesos(precio) : 'Precio a consultar' }
const HECHAS = 'Ya hechas'

export function Catalogo() {
  const [grupo, setGrupo] = useState<string | null>(null)
  const visibles = COLECCION.filter((p) => !grupo || (grupo === HECHAS ? p.hecha : GRUPOS.find((g) => g.nombre === grupo)!.prendas.includes(p.prenda)))
  return (
    <section id="coleccion" className="chi-catalogo" aria-labelledby="titulo-coleccion">
      <div className="chi-catalogo-cabeza">
        <h2 id="titulo-coleccion">Colección</h2>
        <div role="group" aria-label="Filtrar por tipo de prenda">
          {[null, HECHAS, ...GRUPOS.map((g) => g.nombre)].map((nombre) => <button key={nombre ?? 'todo'} type="button" aria-pressed={grupo === nombre} onClick={() => setGrupo(nombre)}>{nombre ?? 'Todo'}</button>)}
        </div>
      </div>
      <ul className="chi-grilla">
        {visibles.map((p) => (
          <li key={p.slug}>
            <Link href={`/la-chilinga/${p.slug}`}>
              <span className="chi-foto">
                <Image src={`/la-chilinga/fotos/${p.slug}-tres.webp`} alt={p.nombre} width={800} height={920} loading="lazy" />
                <Image src={`/la-chilinga/fotos/${p.slug}-espalda.webp`} alt="" width={800} height={920} loading="lazy" className="chi-foto-atras" />
              </span>
              <strong>{p.nombre}</strong>
              {p.hecha && <span className="chi-ficha-precio">{precioDe(p.slug)}</span>}
              <span className="chi-ficha-linea">{PRENDAS[p.prenda]}, {p.epoca.toLowerCase()}</span>
              <span className="chi-muestras" aria-label={`Colores: ${p.variantes.map((v) => v.nombre).join(', ')}`} role="img">
                {p.variantes.map((v) => { const rayas = v.diseno.capas.find((c) => c.tipo === 'rayas' || c.tipo === 'zigzag'); return <i key={v.nombre} style={{ background: rayas ? `linear-gradient(90deg, ${rayas.colores.map((c, i) => `${c} ${(i * 100) / rayas.colores.length}% ${((i + 1) * 100) / rayas.colores.length}%`).join(', ')})` : v.diseno.colores.cuerpo }} /> })}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
