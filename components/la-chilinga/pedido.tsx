'use client'

import { useState } from 'react'
import type { Producto } from '@/lib/la-chilinga/coleccion'
import { EN_TALLE_M, LINEAS, TABLA_DE, TALLES, pedir, pesos, type Tabla } from '@/lib/la-chilinga/venta'

export function TablaTalles({ tabla, nombre }: { tabla: Tabla; nombre: string }) {
  return (
    <>
      <table className="chi-talles">
        <caption className="chi-oculto">Talles de {nombre}</caption>
        <thead><tr><th scope="col">Talle</th>{tabla.columnas.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>{tabla.filas.map(([talle, ...valores]) => <tr key={talle}><th scope="row">{talle}</th>{valores.map((v, i) => <td key={i}>{v}</td>)}</tr>)}</tbody>
      </table>
      <p className="chi-ayuda">{tabla.nota}</p>
    </>
  )
}

/** Precio, talle y pedido por WhatsApp. `version` es la variante elegida, o null si la persona ya la modificó. */
export function Pedido({ producto, version }: { producto: Producto; version: string | null }) {
  const [talle, setTalle] = useState('')
  const linea = LINEAS.find((l) => l.slug === producto.slug)
  const clave = TABLA_DE[producto.prenda], tabla = clave && TALLES[clave]
  const mensaje = `${producto.hecha ? 'Quiero pedir' : 'Quiero consultar por'}: ${producto.nombre}${version === null ? ', con cambios que hice en la página (te mando el proyecto)' : producto.variantes.length > 1 ? `, ${version}` : ''}${talle ? `, talle ${talle}` : ''}.`
  return (
    <section className="chi-pedido" aria-label="Precio y pedido">
      <p className="chi-precio">{linea?.precio ? pesos(linea.precio) : 'Precio a consultar'}{linea?.nota && <small>{linea.nota}</small>}{!producto.hecha && <small>Es una propuesta: se hace por encargo</small>}</p>
      {tabla && <div className="chi-dibujos" role="group" aria-label="Talle">{tabla.filas.map(([t]) => <button key={t} type="button" aria-pressed={talle === t} onClick={() => setTalle(talle === t ? '' : t)}>{t}</button>)}</div>}
      <a className="chi-boton" href={pedir(mensaje)} target="_blank" rel="noopener noreferrer">{producto.hecha ? 'Pedir por WhatsApp' : 'Consultar por WhatsApp'}</a>
      {tabla ? <details><summary>Tabla de talles</summary><TablaTalles tabla={tabla} nombre={producto.nombre} />{EN_TALLE_M.includes(producto.prenda) && <p className="chi-ayuda">El modelo 3D y el molde pintado están en talle M.</p>}</details> : <p className="chi-ayuda">Los talles de esta prenda se consultan por WhatsApp.</p>}
    </section>
  )
}
