import Image from 'next/image'
import { Catalogo } from '@/components/la-chilinga/catalogo'
import { Precios } from '@/components/la-chilinga/precios'
import { Portada } from '@/components/la-chilinga/portada'

const HERRAMIENTAS = [
  { href: '/la-chilinga/estudio', nombre: 'Estudio de indumentaria', texto: 'Armá cualquier prenda desde cero: calce, cuello, mangas, telas y estampas, por bloque y con plano para el taller.' },
  { href: '/la-chilinga/herramientas/coleccion.html', nombre: 'Colección Retro', texto: 'Las 17 prendas originales con ficha técnica y costos relativos.' },
  { href: '/la-chilinga/herramientas/creador.html', nombre: 'Creador de prendas', texto: 'Ocho prendas, catorce tipos de capa, cuellos y tramas.' },
]

export default function Page() {
  return (
    <main id="contenido">
      <Portada />
      <Catalogo />
      <Precios />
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
