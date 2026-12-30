import type { Metadata } from 'next'
import { EstudioPrendas } from '@/components/la-chilinga/estudio-prendas'

export const metadata: Metadata = {
  title: 'Estudio de indumentaria',
  description: 'Armá cualquier prenda desde cero: calce, cuello, mangas, cierres, telas y estampas, por bloque y con plano técnico en centímetros.',
}

export default function Page() {
  return <main id="contenido"><h1 className="chi-oculto">Estudio de indumentaria</h1><EstudioPrendas /></main>
}
