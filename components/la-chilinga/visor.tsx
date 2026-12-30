'use client'

import { useEffect, useRef, useState } from 'react'
import type { Escena, Vista } from '@/lib/la-chilinga/escena'
import type { Diseno } from '@/lib/la-chilinga/tipos'

export const VISTAS: [Vista, string][] = [['frente', 'Frente'], ['tresCuartos', '3/4'], ['lateral', 'Costado'], ['espalda', 'Espalda']]

/** Una prenda en 3D para mirar. `alMostrar` avisa cuando ya se ve (con la escena, para sacarle fotos) o si falló. */
export function Visor({ diseno, nombre, foto, alMostrar }: { diseno: Diseno; nombre: string; foto?: string; alMostrar?: (escena: Escena | null) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), escena = useRef<Escena | null>(null), avisar = useRef(alMostrar), actual = useRef(diseno)
  const [estado, setEstado] = useState<'cargando' | 'lista' | 'error'>('cargando')
  const [vista, setVista] = useState<Vista | null>('tresCuartos')
  const [girando, setGirando] = useState(false)

  useEffect(() => { avisar.current = alMostrar })
  useEffect(() => {
    let viva = true
    const falla = (causa: unknown) => { console.error(causa); if (viva) { setEstado('error'); avisar.current?.(null) } }
    import('@/lib/la-chilinga/escena').then(async ({ Escena }) => {
      if (!viva || !canvas.current) return
      const nueva = new Escena(canvas.current)
      nueva.mirar('tresCuartos', true)
      nueva.alSoltar = () => { setGirando(false); setVista(null) }
      escena.current = nueva
      if (await nueva.mostrar(actual.current)) { setEstado('lista'); avisar.current?.(nueva) }
    }).catch(falla)
    return () => { viva = false; escena.current?.cerrar(); escena.current = null }
  }, [])
  useEffect(() => {
    if (actual.current === diseno) return
    actual.current = diseno
    const e = escena.current
    e?.mostrar(diseno).then((ok) => { if (ok) { setEstado('lista'); avisar.current?.(e) } }).catch((causa) => { console.error(causa); setEstado('error'); avisar.current?.(null) })
  }, [diseno])

  return (
    <div className="chi-visor">
      <div className="chi-lienzo"><canvas ref={canvas} role="img" aria-label={`${nombre} en 3D. Arrastrá para girarla.`} style={{ opacity: estado === 'lista' ? 1 : 0 }} /></div>
      {estado !== 'lista' && (
        <div className="chi-espera">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {foto && <img src={foto} alt={nombre} />}
          <p role="status">{estado === 'error' ? 'Tu navegador no pudo mostrar el 3D. Activá la aceleración por hardware o probá con otro.' : 'Cosiendo la prenda…'}</p>
        </div>
      )}
      <div className="chi-vistas" role="group" aria-label="Vista">
        {VISTAS.map(([v, texto]) => <button key={v} type="button" aria-pressed={vista === v} onClick={() => { setVista(v); setGirando(false); escena.current?.mirar(v) }}>{texto}</button>)}
        <button type="button" aria-pressed={girando} onClick={() => { if (escena.current) { escena.current.girar = !girando; setGirando(!girando); setVista(null) } }}>Girar</button>
      </div>
    </div>
  )
}
