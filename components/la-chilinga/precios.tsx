import Link from 'next/link'
import { TablaTalles } from '@/components/la-chilinga/pedido'
import type { Ficha } from '@/lib/la-chilinga/publicadas'
import { CONTACTO, LINEAS, TALLES, pedir, pesos, type Linea } from '@/lib/la-chilinga/venta'

/** La lista de venta, con lo que se cambió en el panel, y al final las publicadas que ya se fabrican. */
function lineasDe(fichas: Ficha[]): Linea[] {
  const fijas = LINEAS.flatMap((l) => {
    if (!l.slug) return [l]
    const f = fichas.find((x) => x.slug === l.slug)
    return f ? [{ ...l, precio: f.precio || undefined, nota: f.nota, tabla: f.tabla }] : [] // oculta: no se ofrece
  })
  const nuevas = fichas.filter((f) => f.hecha && !LINEAS.some((l) => l.slug === f.slug))
  return [...fijas, ...nuevas.map((f) => ({ nombre: f.nombre, precio: f.precio || undefined, nota: f.nota, tabla: f.tabla, slug: f.slug }))]
}

export function Precios({ fichas }: { fichas: Ficha[] }) {
  return (
    <section id="precios" className="chi-precios" aria-labelledby="titulo-precios">
      <div>
        <h2 id="titulo-precios">Precios y talles</h2>
        <p>Los pedidos se hacen por WhatsApp. Lo que no tiene precio se consulta.</p>
        <a className="chi-boton" href={pedir('Quiero hacer un pedido.')} target="_blank" rel="noopener noreferrer">WhatsApp {CONTACTO.telefono}</a>
        <p><a className="chi-enlace" href={`https://www.instagram.com/${CONTACTO.instagram}/`} target="_blank" rel="noopener noreferrer">Instagram @{CONTACTO.instagram}</a></p>
      </div>
      <ul>
        {lineasDe(fichas).map((l) => (
          <li key={l.slug ?? l.nombre}>
            <h3>{l.slug ? <Link href={`/la-chilinga/${l.slug}`}>{l.nombre}</Link> : l.nombre}</h3>
            <p>{l.precio ? pesos(l.precio) : 'Sin precio'}{l.nota && <small>{l.nota}</small>}</p>
            <a className="chi-enlace" href={pedir(`Quiero ${l.precio ? 'pedir' : 'consultar por'}: ${l.nombre}.`)} target="_blank" rel="noopener noreferrer" aria-label={`${l.precio ? 'Pedir' : 'Consultar'}: ${l.nombre}`}>{l.precio ? 'Pedir' : 'Consultar'}</a>
            {l.tabla && <details><summary>Talles</summary><TablaTalles tabla={TALLES[l.tabla]} nombre={l.nombre} /></details>}
          </li>
        ))}
      </ul>
    </section>
  )
}
