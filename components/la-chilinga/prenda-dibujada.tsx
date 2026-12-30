import { Otras, type Hermana } from '@/components/la-chilinga/otras'
import { Pedido } from '@/components/la-chilinga/pedido'
import { Visor } from '@/components/la-chilinga/visor'
import { fotoDe, type Producto } from '@/lib/la-chilinga/coleccion'
import type { Diseno } from '@/lib/la-chilinga/tipos'

/** Página de una prenda del estudio que no tiene molde cosido: se mira y se pide, sin editor. */
export function PrendaDibujada({ producto, hermanas }: { producto: Producto; hermanas: Hermana[]; admin: boolean; libre: boolean; armado?: Diseno }) {
  return (
    <div className="chi-estudio">
      <Visor diseno={producto.variantes[0].diseno} nombre={producto.nombre} foto={fotoDe(producto, 'tres')} />
      <div className="chi-panel">
        <div className="chi-panel-cabeza"><h1>{producto.nombre}</h1>{producto.descripcion && <p>{producto.descripcion}</p>}</div>
        <Pedido producto={producto} version={producto.variantes[0].nombre} />
        <dl className="chi-datos"><dt>Prenda</dt><dd>{producto.tipo}</dd>{producto.tela && <><dt>Tela</dt><dd>{producto.tela}</dd></>}{producto.tecnica && <><dt>Técnica</dt><dd>{producto.tecnica}</dd></>}</dl>
      </div>
      <Otras prendas={hermanas} />
    </div>
  )
}
