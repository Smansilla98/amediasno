import buzo from './moldes/buzo.json'
import camiseta from './moldes/camiseta.json'
import campera from './moldes/campera.json'
import hoodie from './moldes/hoodie.json'
import impermeable from './moldes/impermeable.json'
import musculosa from './moldes/musculosa.json'
import pantalon from './moldes/pantalon.json'
import recto from './moldes/recto.json'
import top from './moldes/top.json'
import short from './moldes/short.json'
import type { Molde, PrendaId } from './tipos'

/** Los escribe `scripts/la-chilinga/prendas.py` junto con cada modelo: no editar a mano. */
export const MOLDES = { camiseta, musculosa, buzo, hoodie, campera, impermeable, short, pantalon, recto, top } as unknown as Record<PrendaId, Molde>
