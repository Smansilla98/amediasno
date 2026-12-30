'use client'

import { useEffect } from 'react'
import { Button } from '@/components/ui/controls'

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error) }, [error])
  const digest = error instanceof Error && 'digest' in error ? String(error.digest) : ''
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[#f6f7f9] px-4 text-center">
      <h1 className="text-2xl font-bold tracking-tight text-slate-950">No se pudo cargar la página</h1>
      <p className="max-w-sm text-sm text-slate-600">Puede ser un corte momentáneo de la base de datos. Lo que ya guardaste sigue guardado.</p>
      <Button className="mt-2" onClick={() => retry()}>Probar de nuevo</Button>
      {digest && <p className="text-xs text-slate-500">Código para buscarlo en los registros: {digest}</p>}
    </main>
  )
}
