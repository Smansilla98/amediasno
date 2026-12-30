import { PALETA } from '@/lib/la-chilinga/paleta'

const { naranja, hueso, verde, tinta, celeste } = PALETA
/** La corona de rayos del sello, en grande: dos vueltas de triángulos y los puntitos de adentro. */
const COLORES = [naranja, hueso, verde, tinta, celeste, hueso]
const N = 48
const punto = (r: number, a: number) => `${(500 + Math.cos(a) * r).toFixed(1)},${(500 + Math.sin(a) * r).toFixed(1)}`

export function Ronda({ ref }: { ref?: React.Ref<SVGSVGElement> }) {
  const paso = (Math.PI * 2) / N
  return (
    <svg ref={ref} viewBox="0 0 1000 1000" aria-hidden className="chi-ronda">
      <circle cx="500" cy="500" r="492" fill={tinta} />
      {Array.from({ length: N }, (_, i) => <polygon key={i} points={[punto(488, i * paso), punto(488, (i + 1) * paso), punto(392, (i + 0.5) * paso)].join(' ')} fill={COLORES[i % COLORES.length]} />)}
      <circle cx="500" cy="500" r="388" fill={hueso} />
      {Array.from({ length: 60 }, (_, i) => <circle key={i} cx={(500 + Math.cos((i * Math.PI) / 30) * 366).toFixed(1)} cy={(500 + Math.sin((i * Math.PI) / 30) * 366).toFixed(1)} r="6.5" fill={[naranja, verde, celeste][i % 3]} />)}
      <circle cx="500" cy="500" r="345" fill="none" stroke={tinta} strokeWidth="5" />
    </svg>
  )
}
