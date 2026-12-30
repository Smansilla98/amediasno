'use client'

import { useEffect } from 'react'

/**
 * Tapa la página de negro cuando algo parece una captura: Impr Pant, los atajos de recorte, imprimir, guardar, o cuando
 * la ventana pierde el foco. Ningún sitio puede impedir una captura: en el celular el sistema no avisa, y ahí queda la
 * marca de agua (`--sello` en el layout). Quien administra no lo tiene.
 */
export function Escudo() {
  useEffect(() => {
    const raiz = document.documentElement
    let espera = 0, hasta = 0 // después de un atajo de captura queda negro un rato, aunque vuelva el foco
    // Los selectores nativos (color, archivo) también quitan el foco: no son una captura.
    const eligiendo = () => { const a = document.activeElement; return a instanceof HTMLSelectElement || (a instanceof HTMLInputElement && ['color', 'file'].includes(a.type)) }
    const tapar = () => raiz.classList.add('chi-tapado')
    const revisar = () => {
      const falta = hasta - performance.now()
      window.clearTimeout(espera)
      if (falta > 0) { espera = window.setTimeout(revisar, falta); return }
      if (document.visibilityState === 'hidden' || (!document.hasFocus() && !eligiendo())) tapar(); else raiz.classList.remove('chi-tapado')
    }
    const captura = () => { tapar(); hasta = performance.now() + 2500; revisar() }
    const alPerderFoco = () => window.setTimeout(revisar, 0) // el foco puede haber pasado al estudio, que es un iframe
    const tecla = (e: KeyboardEvent) => {
      const orden = e.ctrlKey || e.metaKey, k = e.key.toLowerCase()
      if (orden && (k === 'p' || k === 's')) e.preventDefault()
      if (k === 'printscreen' || (e.metaKey && e.shiftKey) || (orden && (k === 'p' || k === 's')) || (e.ctrlKey && e.shiftKey && k === 's')) captura()
      if (k === 'printscreen') navigator.clipboard?.writeText('').catch(() => {})
    }
    const mensaje = (e: MessageEvent) => {
      const marco = document.querySelector<HTMLIFrameElement>('.chi-marco')
      if (!marco || e.source !== marco.contentWindow) return
      if (e.data?.t === 'estudio:captura') captura()
      else if (e.data?.t === 'estudio:foco') { if (e.data.eligiendo) return; alPerderFoco() }
    }
    const frenar = (e: Event) => { if (e.target instanceof Element && e.target.closest('img, canvas, svg, .chi-visor, .chi-foto, .chi-escenario')) e.preventDefault() }
    const destapar = () => { if (raiz.classList.contains('chi-tapado')) { window.focus(); revisar() } }
    const oyentes: [EventTarget, string, EventListener][] = [
      [window, 'blur', alPerderFoco], [window, 'focus', alPerderFoco], [document, 'visibilitychange', revisar], [window, 'pagehide', tapar], [window, 'pageshow', alPerderFoco],
      [window, 'keydown', tecla as EventListener], [window, 'keyup', ((e: KeyboardEvent) => { if (e.key === 'PrintScreen') tecla(e) }) as EventListener],
      [window, 'beforeprint', tapar], [window, 'afterprint', alPerderFoco], [window, 'message', mensaje as EventListener],
      [document, 'contextmenu', frenar], [document, 'dragstart', frenar], [window, 'pointerdown', destapar],
    ]
    for (const [donde, que, f] of oyentes) donde.addEventListener(que, f)
    raiz.classList.add('chi-con-escudo')
    return () => { for (const [donde, que, f] of oyentes) donde.removeEventListener(que, f); window.clearTimeout(espera); raiz.classList.remove('chi-tapado', 'chi-con-escudo') }
  }, [])
  return null
}
