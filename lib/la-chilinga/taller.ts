/**
 * Cómo se hace cada prenda: las fichas de la Colección Retro, ajustadas a los moldes en 3D.
 * El costo es relativo, para comparar entre prendas; no es un precio.
 */
export type Taller = { hechura: [parte: string, detalle: string][]; complejidad: string; costo: string; produccion: string; simple: string }

const RECTO = 'Recto, con doble costura.'
const FRANJAS = 'Montadas, con las franjas a lo largo. Puño de rib.'
const RANGLAN = 'Ranglan, con ribete hueso de 3 mm del cuello a la sisa. Dobladillo simple.'
const RAICES = 'Banda de Raíces de 4 cm: tres trazos de distinto grosor que se entrecruzan, con mini tambores.'

export const TALLER: Record<string, Taller> = {
  'camiseta-31': {
    hechura: [['Cuello', 'Redondo de rib, 2,5 cm.'], ['Mangas', FRANJAS], ['Ruedo', RECTO]], complejidad: 'Media', costo: 'medio',
    produccion: 'Franjas, trama, números y cartel salen en una sola pasada de sublimación. El sello va aparte, en DTF. Si el número cambia por persona, conviene vinilo textil.',
    simple: 'Las mismas franjas con sello y número en vinilo, sin trama ni cartel.',
  },
  'camiseta-87': {
    hechura: [['Cuello', 'Redondo de rib, 2,5 cm.'], ['Mangas', RANGLAN], ['Ruedo', RECTO]], complejidad: 'Media', costo: 'medio',
    produccion: 'Sublimación total, con el sello en DTF. Si el número cambia por persona, va en vinilo textil.',
    simple: 'Lisa, con sello, logotipo y 87 en vinilo, sin trama.',
  },
  'marcha-roja': {
    hechura: [['Cuello', 'Redondo de rib, 2,5 cm.'], ['Mangas', RANGLAN], ['Ruedo', RECTO]], complejidad: 'Media', costo: 'medio',
    produccion: 'Color y trama se subliman en una pasada. El sello va en DTF y el cuello es de rib cosido.',
    simple: 'Camiseta lisa con el sello en DTF y el chilingo a una tinta, sin trama.',
  },
  'marcha-98': {
    hechura: [['Cuello', 'Redondo de rib.'], ['Mangas', 'Montadas, con ribete hueso de 3 mm del cuello a la sisa y vivo de color en el puño.'], ['Ruedo', RECTO], ['Banda', 'Banda Ronda: cinta con chilingos y logotipo alternados, del cuello al puño.']], complejidad: 'Media a alta', costo: 'medio',
    produccion: 'La trama tono sobre tono pide sublimación total o tela jacquard: hay que confirmar mínimos y plazos con el taller antes de cerrar.',
    simple: 'Camiseta lisa con el chilingo a una tinta y la banda estampada en lugar de la cinta.',
  },
  'franjas-ronda': {
    hechura: [['Cuello', 'Redondo de rib, 2 cm.'], ['Mangas', FRANJAS], ['Ruedo', RECTO]], complejidad: 'Media', costo: 'medio',
    produccion: 'Franjas, trama y sello grande se subliman juntos: no suma costo por color. Se corta después de sublimar, para que no aparezca blanco en las costuras.',
    simple: 'Sin sublimación no hay franjas: remera lisa con sello a una tinta y logotipo en la espalda.',
  },
  'franjas-limpia': {
    hechura: [['Cuello', 'Redondo de rib, 2 cm.'], ['Mangas', FRANJAS], ['Ruedo', RECTO]], complejidad: 'Baja', costo: 'bajo a medio',
    produccion: 'Se sublima en una pasada. Si el taller consigue tela ya rayada en estos tres colores, sólo queda estampar el sello, que es lo más barato.',
    simple: 'Ya es la versión simple.',
  },
  'rayos-92': {
    hechura: [['Cuello', 'Redondo de rib, 2 cm.'], ['Mangas', 'Montadas y lisas, con doble costura en el ruedo.'], ['Ruedo', RECTO]], complejidad: 'Media', costo: 'bajo a medio',
    produccion: 'En algodón son tres sablones, uno por color, con registro cuidado. En poliéster sale en una pasada de sublimación. En DTF es mucha superficie.',
    simple: 'Un solo zigzag central a una tinta y el sello en DTF.',
  },
  'campera-pista-72': {
    hechura: [['Cuello', 'Alto, de 6 cm.'], ['Cierre', 'Completo, de dientes plásticos mate, con tirador mate.'], ['Mangas', 'Montadas, con puño de elástico simple.'], ['Cintura', 'Banda de 5 cm con elástico simple.'], ['Bolsillos', 'Dos laterales de vivo, con cierre mate.'], ['Banda', RAICES]], complejidad: 'Baja a media', costo: 'medio',
    produccion: 'Lo delicado es que la banda quede alineada a lo largo de la manga. Conviene una prueba de tinta sobre la tela.',
    simple: 'Banda y logos en hueso, a una sola tinta.',
  },
  'rompevientos-raices-91': {
    hechura: [['Cuello', 'Alto, de 8 cm, con la capucha guardada adentro.'], ['Cierre', 'Completo, plástico mate, con solapa interna contra el viento.'], ['Mangas', 'Montadas, con puño de elástico simple.'], ['Cintura', 'Jareta con cordón y topes plásticos mate.'], ['Bolsillos', 'Dos laterales, con cierre mate.'], ['Panel', 'Diagonal, con vivo hueso de 3 mm en los dos bordes.']], complejidad: 'Media a alta', costo: 'medio a alto',
    produccion: 'Los colores salen de paneles cortados, no impresos, así que lleva más costura. El nylon pide DTF o tintas especiales.',
    simple: 'Liso, con canesú recto y chilingo de pecho y espalda a una tinta.',
  },
  'buzo-ronda-86': {
    hechura: [['Cuello', 'Redondo de rib, 3 cm.'], ['Mangas', 'Montadas, con caída de hombro. Puño de 6 cm.'], ['Cintura', 'Banda de 7 cm.'], ['Bloque', 'Vivo hueso de 3 mm entre los hombros y el cuerpo.']], complejidad: 'Media', costo: 'medio',
    produccion: 'El bloque de hombros se corta y se cose, no se imprime. En algodón, la trama sale con tinta al agua a una tinta; para sublimarla, la frisa tiene que ser de poliéster.',
    simple: 'El bloque de hombros y el sello en el pecho, sin trama.',
  },
  'canguro-raices': {
    hechura: [['Capucha', 'De doble capa, con cordón de punta mate.'], ['Mangas', 'Montadas, con puño al tono.'], ['Cintura', 'Banda de 7 cm.'], ['Bolsillo', 'Canguro, con aberturas laterales y doble costura.']], complejidad: 'Media', costo: 'medio',
    produccion: 'La espalda combina una tinta y el sello en DTF. Conviene una prueba de registro para que las dos cosas queden alineadas.',
    simple: 'Todo a una tinta hueso, también el sello.',
  },
  'pantalon-pista-72': {
    hechura: [['Cintura', 'Elástico de 7 cm con cordón.'], ['Piernas', 'Con costura lateral y puño elástico.'], ['Bolsillos', 'Dos laterales en diagonal.'], ['Banda', RAICES]], complejidad: 'Baja a media', costo: 'medio',
    produccion: 'Misma tela que la campera, para que el conjunto combine, y el mismo cuidado con la banda a lo largo de la pierna.',
    simple: 'Liso, con la banda a una tinta y sin logo en la pierna.',
  },
  'jogger-ronda': {
    hechura: [['Cintura', 'De 7 cm, con cordón.'], ['Piernas', 'Levemente cónicas, con puño de 6 cm.'], ['Bolsillos', 'Dos laterales en diagonal y uno trasero con vivo.'], ['Banda', 'Banda Ronda de 4 cm, de la cintura al puño.']], complejidad: 'Baja', costo: 'bajo a medio',
    produccion: 'La cinta se compra hecha y se cose. Es la misma de la Marcha 98: así se comparte el mínimo de producción.',
    simple: 'La banda estampada a una tinta en lugar de la cinta cosida.',
  },
  'short-pista-72': {
    hechura: [['Cintura', 'Elástico de 6 cm con cordón.'], ['Piernas', 'Rectas, a mitad de muslo.'], ['Ruedo', 'Ribete de 1 cm.'], ['Bolsillos', 'Dos laterales en diagonal.'], ['Banda', 'Banda de Raíces de 3,5 cm sobre la costura lateral.']], complejidad: 'Baja', costo: 'bajo',
    produccion: 'Corte simple; la banda y los logos van impresos. Puede llevar slip interno de red.',
    simple: 'Liso, con la cintura de color y el chilingo a una tinta.',
  },
  'short-ronda': {
    hechura: [['Cintura', 'De 6 cm, con cordón interno.'], ['Piernas', 'Corte de fútbol, holgado.'], ['Ruedo', 'Ribete de 1 cm.'], ['Banda', 'Banda Ronda de 3,5 cm.']], complejidad: 'Media', costo: 'bajo a medio',
    produccion: 'Se sublima junto con la camiseta. La cinta es la misma de la Marcha 98 y el Jogger.',
    simple: 'Liso, con el sello en DTF y el número en vinilo.',
  },
  'musculosa-marcha': {
    hechura: [['Cuello', 'Redondo profundo, con ribete de 1,5 cm.'], ['Sisas', 'Amplias, con ribete de 1,5 cm.'], ['Ruedo', RECTO]], complejidad: 'Media', costo: 'medio',
    produccion: 'Sublimación total más los ribetes cosidos.',
    simple: 'Lisa, con el sello en DTF y el logotipo a una tinta.',
  },
  'musculosa-franjas': {
    hechura: [['Cuello', 'Redondo profundo, con ribete de 1,5 cm.'], ['Sisas', 'Amplias, con ribete de 1,5 cm.'], ['Ruedo', RECTO]], complejidad: 'Media', costo: 'medio',
    produccion: 'Una pasada de sublimación, con el sello en DTF.',
    simple: 'Lisa, con sello y logotipo.',
  },
}
