/** Cruza las prendas de la colección con el catálogo del panel. No hay un dato que las una: se compara el nombre. */
const SIN_PESO = new Set(['de', 'del', 'la', 'el', 'las', 'los', 'y', 'con', 'para', 'a', 'chilinga'])
const IGUALES: Record<string, string> = { remera: 'camiseta', pantalones: 'pantalon', shorts: 'short', canguro: 'buzo', hoodie: 'buzo', rompeviento: 'rompevientos' }
/** El tipo de prenda no alcanza para unir: un producto «Camiseta» no puede marcar todas las camisetas. */
const TIPOS = new Set(['camiseta', 'musculosa', 'top', 'buzo', 'campera', 'rompevientos', 'short', 'pantalon', 'jogger', 'calza', 'biker', 'vestido', 'gorra', 'impermeable'])

const palabras = (nombre: string) => new Set(nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter((p) => p && !SIN_PESO.has(p)).map((p) => IGUALES[p] ?? p))
const contiene = (a: Set<string>, b: Set<string>) => [...b].every((p) => a.has(p))

/** Nombre del producto que corresponde a la prenda: uno contiene todas las palabras del otro y comparten algo más que el tipo. */
export function enElCatalogo(prenda: string, productos: string[]) {
  const p = palabras(prenda)
  return productos.find((nombre) => { const q = palabras(nombre); return (contiene(p, q) || contiene(q, p)) && [...q].some((x) => p.has(x) && !TIPOS.has(x)) })
}
