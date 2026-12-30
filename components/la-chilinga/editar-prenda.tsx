'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { borrarFicha, guardarFicha } from '@/app/actions/showcase'
import { CamposDeFicha } from '@/components/la-chilinga/campos-ficha'
import type { CamposFicha } from '@/lib/la-chilinga/ficha'
import type { Result } from '@/lib/session'

const SIN_RED = { ok: false as const, error: 'No hay conexión con el servidor. Probá de nuevo en un momento.' }

export function EditarPrenda({ slug, campos: iniciales, delEstudio, fotos }: { slug: string; campos: CamposFicha; delEstudio: boolean; fotos: string[] }) {
  const router = useRouter()
  const [guardados, setGuardados] = useState(iniciales)
  const [campos, setCampos] = useState(iniciales)
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState<{ texto: string; error?: boolean } | null>(null)
  const cambio = JSON.stringify(campos) !== JSON.stringify(guardados)

  async function hacer(accion: () => Promise<Result<void>>, listo: () => void) {
    setOcupado(true); setAviso(null)
    const r = await accion().catch(() => SIN_RED)
    setOcupado(false)
    if (r.ok) listo(); else setAviso({ texto: r.error, error: true })
  }
  const guardar = (e: FormEvent) => { e.preventDefault(); void hacer(() => guardarFicha(slug, campos), () => { setGuardados(campos); setAviso({ texto: 'Cambios guardados.' }); router.refresh() }) }
  function borrar() {
    if (!window.confirm(delEstudio ? `¿Borrar «${guardados.nombre}»? Se borran también sus fotos y su diseño, y no se puede deshacer. Si sólo querés sacarla de la página, ocultala.` : `¿Volver «${guardados.nombre}» a como venía? Se pierden los cambios de nombre, precio, textos y orden, y queda oculta.`)) return
    void hacer(() => borrarFicha(slug), () => { if (delEstudio) router.push('/la-chilinga/editar'); else window.location.reload() })
  }

  return (
    <div className="chi-editar">
      <aside>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className="chi-editar-fotos">{fotos.map((f, i) => <img key={f} src={f} alt={`${guardados.nombre}, ${i ? 'espalda' : 'frente'}`} width={800} height={920} />)}</div>
        <Link className="chi-boton-claro" href={`/la-chilinga/${slug}`}>Ver en la página</Link>
        {delEstudio ? <a className="chi-boton-claro" href={`/la-chilinga/estudio?prenda=${slug}`}>Editar el diseño en el estudio</a>
          : <p className="chi-ayuda">El dibujo de esta prenda viene con la página. Para cambiarlo, armá una versión nueva en el estudio.</p>}
        <button type="button" className="chi-boton-claro chi-peligro" disabled={ocupado} onClick={borrar}>{delEstudio ? 'Borrar prenda' : 'Volver a los datos originales'}</button>
      </aside>
      <form onSubmit={guardar}>
        <h1>{guardados.nombre}</h1>
        <CamposDeFicha valor={campos} onChange={setCampos} />
        <div className="chi-guardar">
          <button className="chi-boton" disabled={ocupado || !cambio}>{ocupado ? 'Guardando…' : 'Guardar cambios'}</button>
          <p role={aviso?.error ? 'alert' : 'status'} className={aviso?.error ? 'chi-error' : undefined}>{aviso?.texto ?? (cambio ? 'Hay cambios sin guardar.' : '')}</p>
        </div>
      </form>
    </div>
  )
}
