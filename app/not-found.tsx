import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Página no encontrada' }

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[#f6f7f9] px-4 text-center">
      <h1 className="text-2xl font-bold tracking-tight text-slate-950">Esta página no existe</h1>
      <p className="max-w-sm text-sm text-slate-600">Puede que el enlace esté mal escrito o que ya no esté.</p>
      <Link href="/" className="mt-2 font-semibold text-slate-950 underline underline-offset-4">Ir al inicio</Link>
    </main>
  )
}
