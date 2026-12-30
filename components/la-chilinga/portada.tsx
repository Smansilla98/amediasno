'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { Ronda } from '@/components/la-chilinga/ronda'
import type { Escena } from '@/lib/la-chilinga/escena'
import type { Diseno } from '@/lib/la-chilinga/tipos'

export type EnPortada = { slug: string; nombre: string; foto: string; diseno: Diseno; fondo: string }

export function Portada({ prendas }: { prendas: EnPortada[] }) {
  const primera = useRef(prendas) // el 3D se arma una sola vez
  const canvas = useRef<HTMLCanvasElement>(null)
  const ronda = useRef<SVGSVGElement>(null)
  const escena = useRef<Escena | null>(null)
  const [indice, setIndice] = useState(0)
  const actual = useRef(0) // la que se eligió, aunque el 3D todavía no haya cargado
  const [estado, setEstado] = useState<'cargando' | 'lista' | 'foto'>('cargando')
  const { slug, fondo, nombre, foto } = prendas[indice] ?? prendas[0]

  useEffect(() => {
    let viva = true
    import('@/lib/la-chilinga/escena').then(({ Escena }) => {
      if (!viva || !canvas.current) return
      const nueva = new Escena(canvas.current, { zoom: false, resolucion: 3072 })
      nueva.mirar('tresCuartos', true)
      nueva.girar = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      // La ronda gira con la prenda: arrastrar una mueve la otra.
      nueva.alGirar = (angulo) => { if (ronda.current) ronda.current.style.transform = `rotate(${(-angulo * 57.3).toFixed(2)}deg)` }
      escena.current = nueva
      return nueva.mostrar(primera.current[actual.current].diseno).then((ok) => { if (ok) setEstado('lista') })
    }).catch(() => { if (viva) setEstado('foto') }) // sin WebGL: queda la foto
    return () => { viva = false; escena.current?.cerrar(); escena.current = null }
  }, [])

  function pasar(salto: number) {
    const siguiente = (indice + salto + prendas.length) % prendas.length
    setIndice(siguiente); actual.current = siguiente
    escena.current?.mostrar(prendas[siguiente].diseno).then((ok) => { if (ok) setEstado('lista') }).catch(() => setEstado('foto'))
  }

  return (
    <section className="chi-portada" style={{ backgroundColor: fondo }}>
      <div className="chi-escenario">
        <Ronda ref={ronda} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {estado !== 'lista' && <img src={foto} alt={nombre} className="chi-escenario-foto" />}
        <div className="chi-lienzo"><canvas ref={canvas} role="img" aria-label={`${nombre} en 3D. Arrastrá para girarla.`} style={{ opacity: estado === 'lista' ? 1 : 0 }} /></div>
      </div>
      <div className="chi-portada-texto">
        <h1>Ropa para salir a tocar</h1>
        <p>La colección de la escuela en 3D. Girala, cambiale los colores y ponele tu número.</p>
        <a href="#coleccion" className="chi-boton">Ver la colección</a>
      </div>
      <div className="chi-portada-prenda">
        <p aria-live="polite">{nombre}</p>
        <Link href={`/la-chilinga/${slug}`}>Diseñar esta</Link>
        <div hidden={prendas.length < 2}>
          <button type="button" onClick={() => pasar(-1)} aria-label="Prenda anterior">‹</button>
          <button type="button" onClick={() => pasar(1)} aria-label="Prenda siguiente">›</button>
        </div>
      </div>
    </section>
  )
}
