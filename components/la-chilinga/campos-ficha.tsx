import { GRUPOS } from '@/lib/la-chilinga/coleccion'
import type { CamposFicha } from '@/lib/la-chilinga/ficha'

const TABLAS = [['', 'Sin tabla: se consultan'], ['camiseta', 'Camiseta'], ['campera', 'Campera'], ['top', 'Top'], ['numerico', 'Numérico (S equivale a 34 y 36)']]

/** Los datos de una prenda, iguales al publicarla y en el panel. */
export function CamposDeFicha({ valor, onChange }: { valor: CamposFicha; onChange: (valor: CamposFicha) => void }) {
  const poner = (cambio: Partial<CamposFicha>) => onChange({ ...valor, ...cambio })
  return (
    <div className="chi-campos">
      <label>Nombre<input value={valor.nombre} required maxLength={80} autoComplete="off" onChange={(e) => poner({ nombre: e.target.value })} /></label>
      <label>Precio en pesos<input inputMode="numeric" autoComplete="off" value={valor.precio ? valor.precio.toLocaleString('es-AR') : ''} placeholder="Vacío: a consultar" onChange={(e) => { const n = e.target.value.replace(/\D/g, '').slice(0, 9); poner({ precio: n ? Number(n) : null }) }} /></label>
      <label>Aclaración del precio<input value={valor.nota} maxLength={80} autoComplete="off" placeholder="Por ejemplo: En preventa" onChange={(e) => poner({ nota: e.target.value })} /></label>
      <label>Dónde aparece<select value={valor.grupo} onChange={(e) => poner({ grupo: e.target.value })}>{GRUPOS.map((g) => <option key={g.nombre}>{g.nombre}</option>)}</select></label>
      <label>Tabla de talles<select value={valor.tabla} onChange={(e) => poner({ tabla: e.target.value })}>{TABLAS.map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}</select></label>
      <label className="chi-campo-ancho">Descripción<textarea rows={3} value={valor.descripcion} maxLength={1000} onChange={(e) => poner({ descripcion: e.target.value })} /></label>
      <label>Tela<input value={valor.tela} maxLength={160} autoComplete="off" onChange={(e) => poner({ tela: e.target.value })} /></label>
      <label>Técnica<input value={valor.tecnica} maxLength={160} autoComplete="off" onChange={(e) => poner({ tecnica: e.target.value })} /></label>
      <label className="chi-tilde"><input type="checkbox" checked={valor.hecha} onChange={(e) => poner({ hecha: e.target.checked })} /><span><strong>Ya se fabrica</strong>El botón dice «Pedir» y aparece en Precios. Si no, figura como propuesta por encargo.</span></label>
      <label className="chi-tilde"><input type="checkbox" checked={valor.visible} onChange={(e) => poner({ visible: e.target.checked })} /><span><strong>A la vista de todos</strong>Si lo apagás, sólo la ves desde el panel.</span></label>
    </div>
  )
}
