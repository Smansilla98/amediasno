import Link from 'next/link'
import { TablaTalles } from '@/components/la-chilinga/pedido'
import { CONTACTO, LINEAS, TALLES, pedir, pesos } from '@/lib/la-chilinga/venta'

export function Precios() {
  return (
    <section id="precios" className="chi-precios" aria-labelledby="titulo-precios">
      <div>
        <h2 id="titulo-precios">Precios y talles</h2>
        <p>Los pedidos se hacen por WhatsApp. Lo que no tiene precio se consulta.</p>
        <a className="chi-boton" href={pedir('Quiero hacer un pedido.')} target="_blank" rel="noopener noreferrer">WhatsApp {CONTACTO.telefono}</a>
        <p><a className="chi-enlace" href={`https://www.instagram.com/${CONTACTO.instagram}/`} target="_blank" rel="noopener noreferrer">Instagram @{CONTACTO.instagram}</a></p>
      </div>
      <ul>
        {LINEAS.map((l) => (
          <li key={l.nombre}>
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
