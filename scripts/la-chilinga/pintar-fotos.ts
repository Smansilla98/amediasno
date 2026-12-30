/** Punto de entrada para `fotos.py`: pinta en el navegador la textura y el relieve de cada producto. */
import { COLECCION } from '../../lib/la-chilinga/coleccion'
import { MOLDES } from '../../lib/la-chilinga/moldes'
import { colorDe, pintar, pintarRelieve, preparar } from '../../lib/la-chilinga/pintar'

const ANCHO = 4096
Object.assign(globalThis, {
  slugs: () => COLECCION.map((p) => p.slug),
  async pintarProducto(slug: string) {
    const { prenda, variantes: [{ diseno }] } = COLECCION.find((p) => p.slug === slug)!
    await preparar(diseno)
    const color = document.createElement('canvas'), relieve = document.createElement('canvas')
    pintar(color, MOLDES[prenda], diseno, ANCHO)
    pintarRelieve(relieve, MOLDES[prenda], prenda, ANCHO)
    const partes = Object.fromEntries((['cuerpo', 'cuello', 'capucha', 'cierre', 'cordon'] as const).map((parte) => [parte, colorDe(diseno, parte)]))
    return { prenda, partes: { ...partes, bolsillo: diseno.colores.bolsillo ?? null }, color: color.toDataURL('image/png'), relieve: relieve.toDataURL('image/png') }
  },
})
