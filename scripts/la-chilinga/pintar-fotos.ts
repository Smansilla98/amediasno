/** Punto de entrada para `fotos.py`: pinta en el navegador la textura y el relieve de cada producto. */
import { COLECCION } from '../../lib/la-chilinga/coleccion'
import { Escena } from '../../lib/la-chilinga/escena'
import { MOLDES } from '../../lib/la-chilinga/moldes'
import { colorDe, pintar, pintarRelieve, preparar } from '../../lib/la-chilinga/pintar'
import { TELAS, telaDe } from '../../lib/la-chilinga/telas'
import { mapasDe } from '../../lib/la-chilinga/tejidos'

const ANCHO = 4096
/** Los píxeles crudos: por un canvas, el alfa (el alto de las arrugas) estropearía los colores. */
const crudo = (datos: Uint8Array) => { let s = ''; for (let i = 0; i < datos.length; i += 30000) s += String.fromCharCode(...datos.subarray(i, i + 30000)); return btoa(s) }
Object.assign(globalThis, {
  slugs: () => COLECCION.map((p) => p.slug),
  async moldePintado(slug: string) {
    const caja = document.body.appendChild(document.createElement('div')), escena = new Escena(caja.appendChild(document.createElement('canvas')))
    await escena.mostrar(COLECCION.find((p) => p.slug === slug)!.variantes[0].diseno)
    return crudo(new Uint8Array(await (await escena.moldePintado()).arrayBuffer()))
  },
  async pintarProducto(slug: string) {
    const { prenda, variantes: [{ diseno }] } = COLECCION.find((p) => p.slug === slug)!
    await preparar(diseno)
    const color = document.createElement('canvas'), relieve = document.createElement('canvas')
    pintar(color, MOLDES[prenda], diseno, ANCHO)
    pintarRelieve(relieve, MOLDES[prenda], prenda, ANCHO)
    const partes = Object.fromEntries((['cuerpo', 'cuello', 'capucha', 'cierre', 'cordon'] as const).map((parte) => [parte, colorDe(diseno, parte)]))
    const elegida = telaDe(diseno), tela = TELAS[elegida.id], m = MOLDES[prenda]
    const mapas = Object.fromEntries(Object.entries(mapasDe(tela, 1)).map(([n, t]) => [n, { lado: t.image.width, datos: crudo(t.image.data as Uint8Array) }]))
    return { tela: { ...tela, arrugas: tela.arrugas * elegida.arrugas }, ancho: 2 * (m.x1 - m.x0), alto: m.y1 - m.y0, mapas, prenda, partes: { ...partes, bolsillo: diseno.colores.bolsillo ?? null }, color: color.toDataURL('image/png'), relieve: relieve.toDataURL('image/png') }
  },
})
