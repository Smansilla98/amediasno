import Link from 'next/link'
import { fotoDe, type Producto } from '@/lib/la-chilinga/coleccion'

export type Hermana = Pick<Producto, 'slug' | 'nombre' | 'version'>

export function Otras({ prendas }: { prendas: Hermana[] }) {
  if (!prendas.length) return null
  return (
    <nav className="chi-otras" aria-label="Otras prendas">
      <h2>Seguí mirando</h2>
      <ul>{prendas.map((p) => <li key={p.slug}><Link href={`/la-chilinga/${p.slug}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={fotoDe(p, 'tres')} alt="" width={800} height={920} loading="lazy" /><span>{p.nombre}</span></Link></li>)}</ul>
    </nav>
  )
}
