import Link from 'next/link'
import { TablaTalles } from '@/components/la-chilinga/pedido'
import type { Ficha } from '@/lib/la-chilinga/publicadas'
import { CONTACTO, LINEAS, TALLES, pedir, pesos, type Linea } from '@/lib/la-chilinga/venta'

/** La lista de venta, con lo que se cambió en el panel, y al final las publicadas que ya se fabrican. */
function lineasDe(fichas: Ficha[]): Linea[] {
  const fijas = LINEAS.flatMap((l) => {
    const f = fichas.find((x) => x.slug === l.slug)
    return f ? [{ ...l, precio: f.precio || undefined, nota: f.nota, tabla: f.tabla }] : [] // oculta: no se ofrece
  })
  const nuevas = fichas.filter((f) => f.hecha && !LINEAS.some((l) => l.slug === f.slug))
  return [...fijas, ...nuevas.map((f) => ({ nombre: f.nombre, precio: f.precio || undefined, nota: f.nota, tabla: f.tabla, slug: f.slug }))]
}

export function Precios({ fichas }: { fichas: Ficha[] }) {
  const lineas = lineasDe(fichas)
  return (
    <section id="precios" className="chi-precios" aria-labelledby="titulo-precios">
      <div>
        <h2 id="titulo-precios">Precios y talles</h2>
        <p>{lineas.length ? 'Los pedidos se hacen por WhatsApp. Lo que no tiene precio se consulta.' : 'Pronto vas a ver acá los precios. Mientras tanto, consultanos por WhatsApp.'}</p>
        <a className="chi-boton" href={pedir(lineas.length ? 'Quiero hacer un pedido.' : 'Quiero consultar por la ropa de La Chilinga.')} target="_blank" rel="noopener noreferrer">WhatsApp {CONTACTO.telefono}</a>
        <p><a className="chi-enlace" href={`https://www.instagram.com/${CONTACTO.instagram}/`} target="_blank" rel="noopener noreferrer">Instagram @{CONTACTO.instagram}</a></p>
      </div>
      {lineas.length > 0 && <ul>
        {lineas.map((l) => (
          <li key={l.slug}>
            <h3><Link href={`/la-chilinga/${l.slug}`}>{l.nombre}</Link></h3>
            <p>{l.precio ? pesos(l.precio) : 'Sin precio'}{l.nota && <small>{l.nota}</small>}</p>
            <a className="chi-enlace" href={pedir(`Quiero ${l.precio ? 'pedir' : 'consultar por'}: ${l.nombre}.`)} target="_blank" rel="noopener noreferrer" aria-label={`${l.precio ? 'Pedir' : 'Consultar'}: ${l.nombre}`}>{l.precio ? 'Pedir' : 'Consultar'}</a>
            {l.tabla && <details><summary>Talles</summary><TablaTalles tabla={TALLES[l.tabla]} nombre={l.nombre} /></details>}
          </li>
        ))}
      </ul>}
    </section>
  )
}
