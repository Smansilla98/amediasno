'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { dejarDatos } from '@/app/actions/contactos'

/** Datos de contacto que se piden antes de personalizar. */
export function FormularioDatos({ boton, alListo }: { boton: string; alListo?: () => void }) {
  const [estado, setEstado] = useState<{ ocupado?: boolean; error?: string }>({})
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget), v = (n: string) => String(f.get(n) ?? '')
    setEstado({ ocupado: true })
    const r = await dejarDatos({ nombre: v('nombre'), telefono: v('telefono'), email: v('email'), web: v('web') }).catch(() => ({ ok: false as const, error: 'No hay conexión. Probá de nuevo.' }))
    setEstado(r.ok ? { ocupado: true } : { error: r.error })
    if (r.ok) alListo?.()
  }
  return (
    <form className="chi-datos-contacto" onSubmit={enviar}>
      <label>Nombre<input name="nombre" required minLength={2} maxLength={80} autoComplete="name" /></label>
      <label>WhatsApp<input name="telefono" type="tel" inputMode="tel" required maxLength={40} autoComplete="tel" placeholder="11 2345 6789" /></label>
      <label>Mail (opcional)<input name="email" type="email" maxLength={120} autoComplete="email" /></label>
      <label className="chi-oculto" aria-hidden="true">No completar<input name="web" tabIndex={-1} autoComplete="off" /></label>
      <p className="chi-ayuda">Guardamos tus datos y lo que armes para escribirte y ofrecerte la prenda. No los compartimos.</p>
      {estado.error && <p role="alert" className="chi-error">{estado.error}</p>}
      <button className="chi-boton" disabled={estado.ocupado}>{estado.ocupado ? 'Guardando…' : boton}</button>
    </form>
  )
}

export function DialogoDatos({ alListo, alCerrar }: { alListo: () => void; alCerrar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialogo.current?.showModal() }, [])
  return (
    <dialog ref={dialogo} className="chi-dialogo chi-dialogo-datos" aria-labelledby="titulo-datos" onClose={alCerrar}>
      <header><h2 id="titulo-datos">Dejanos tus datos y personalizala</h2><button type="button" className="chi-boton-claro" onClick={() => dialogo.current?.close()}>Ahora no</button></header>
      <div className="chi-dialogo-lado"><FormularioDatos boton="Empezar a personalizar" alListo={() => { alListo(); dialogo.current?.close() }} /></div>
    </dialog>
  )
}
