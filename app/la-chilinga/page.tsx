import Image from 'next/image'
import { Catalogo, type EnCatalogo } from '@/components/la-chilinga/catalogo'
import { Precios } from '@/components/la-chilinga/precios'
import { Portada } from '@/components/la-chilinga/portada'
import { fotoDe, grupoDe, type Variante } from '@/lib/la-chilinga/coleccion'
import { PALETA } from '@/lib/la-chilinga/paleta'
import { leerFichas, publicas, type Ficha } from '@/lib/la-chilinga/publicadas'
import { PRENDAS } from '@/lib/la-chilinga/tipos'

/** Prendas de la portada y el color de fondo con el que contrastan. */
const DESTACADAS: [slug: string, fondo: string][] = [['impermeable-30', PALETA.celeste], ['camiseta-87', PALETA.verde], ['canguro-raices', PALETA.naranja], ['campera-pista-72', PALETA.naranja], ['musculosa-marcha', PALETA.celeste]]

const muestra = ({ nombre, diseno }: Variante) => {
  const rayas = diseno.capas.find((c) => c.tipo === 'rayas' || c.tipo === 'zigzag')
  return { nombre, fondo: rayas ? `linear-gradient(90deg, ${rayas.colores.map((c, i) => `${c} ${(i * 100) / rayas.colores.length}% ${((i + 1) * 100) / rayas.colores.length}%`).join(', ')})` : diseno.colores.cuerpo }
}
const enCatalogo = (p: Ficha): EnCatalogo => ({ slug: p.slug, version: p.version, nombre: p.nombre, hecha: p.hecha, precio: p.precio, grupo: grupoDe(p), detalle: p.tipo ?? `${PRENDAS[p.prenda]}, ${p.epoca.toLowerCase()}`, muestras: p.variantes.map(muestra) })

const HERRAMIENTAS = [
  { href: '/la-chilinga/estudio', nombre: 'Estudio de indumentaria', texto: 'Armá cualquier prenda desde cero: calce, cuello, mangas, telas y estampas, por bloque y con plano para el taller.' },
  { href: '/la-chilinga/herramientas/coleccion.html', nombre: 'Colección Retro', texto: 'Las 17 prendas originales con ficha técnica y costos relativos.' },
  { href: '/la-chilinga/herramientas/creador.html', nombre: 'Creador de prendas', texto: 'Ocho prendas, catorce tipos de capa, cuellos y tramas.' },
]

export default async function Page() {
  const fichas = publicas(await leerFichas())
  const elegidas = DESTACADAS.flatMap(([slug, fondo]) => { const p = fichas.find((f) => f.slug === slug); return p ? [{ p, fondo }] : [] })
  const portada = (elegidas.length ? elegidas : fichas.slice(0, 5).map((p, i) => ({ p, fondo: [PALETA.celeste, PALETA.naranja, PALETA.verde][i % 3] }))).map(({ p, fondo }) => ({ slug: p.slug, nombre: p.nombre, foto: fotoDe(p, 'tres'), diseno: p.variantes[0].diseno, fondo }))
  return (
    <main id="contenido">
      {portada.length > 0 && <Portada prendas={portada} />}
      <Catalogo prendas={fichas.map(enCatalogo)} />
      <Precios fichas={fichas} />
      <section className="chi-taller" aria-labelledby="taller">
        <div>
          <h2 id="taller">Del molde a la prenda</h2>
          <p>Cada modelo se cose en la computadora a partir de su molde plano y cae sobre un maniquí, como en el taller. Por eso el dibujo está en centímetros: un sello de 8,5 cm en pantalla mide 8,5 cm en la tela.</p>
        </div>
        <Image src="/la-chilinga/fotos/molde.webp" alt="Molde plano de la Camiseta 31: frente y espalda con las franjas, el número y el cartel TODOS" width={1400} height={760} />
      </section>
      <section className="chi-prototipos" aria-labelledby="prototipos">
        <h2 id="prototipos">Más herramientas</h2>
        <p>El estudio arma prendas nuevas para cada bloque. También siguen los dos prototipos con los que nació el proyecto. Se usan mejor en computadora.</p>
        <ul>{HERRAMIENTAS.map((p) => <li key={p.href}><a href={p.href}><strong>{p.nombre}</strong><span>{p.texto}</span></a></li>)}</ul>
      </section>
      <footer className="chi-pie">
        <Image src="/la-chilinga/marca/a-medias-no-hueso.webp" alt="A Medias No" width={168} height={168} />
        <Image src="/la-chilinga/marca/sello-tricolor.webp" alt="La Chilinga" width={112} height={112} />
        <p>Ropa hecha por A Medias No para La Chilinga, Escuela Popular del Tambor. En «Ya hechas» están las prendas que ya existen; los demás diseños son propuestas: colores y medidas se confirman con el taller antes de producir.</p>
      </footer>
    </main>
  )
}
