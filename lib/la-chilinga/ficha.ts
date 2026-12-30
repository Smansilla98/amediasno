import { UserError } from '@/lib/session'
import { esGrupo, esTabla } from './publicadas'

/** Lo que se edita de cada prenda, igual al publicar y en el panel. */
export type CamposFicha = { nombre: string; descripcion: string; precio: number | null; nota: string; tabla: string; grupo: string; tela: string; tecnica: string; hecha: boolean; visible: boolean }

const texto = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max)
/** Valida los campos. Un texto vacío queda vacío y precio 0 es «a consultar»: no vuelven a heredar lo del código. */
export function datosDe(c: Partial<Record<keyof CamposFicha, unknown>>) {
  const name = texto(c.nombre, 80), price = c.precio === null || c.precio === undefined ? 0 : c.precio
  if (!name) throw new UserError('Poné un nombre para la prenda.')
  if (typeof price !== 'number' || !Number.isInteger(price) || price < 0 || price > 100_000_000) throw new UserError('Revisá el precio: va en pesos, sin centavos.')
  return {
    name, price, description: texto(c.descripcion, 1000), priceNote: texto(c.nota, 80), sizeTable: esTabla(c.tabla) ? c.tabla : '',
    groupName: esGrupo(c.grupo) ? c.grupo : 'Más prendas', fabric: texto(c.tela, 160), technique: texto(c.tecnica, 160), made: c.hecha === true, visible: c.visible !== false,
  }
}
