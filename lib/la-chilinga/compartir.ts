import type { Metadata } from 'next'

/** Los enlaces compartidos necesitan direcciones completas: WhatsApp no resuelve las relativas. */
const dominio = process.env.RAILWAY_PUBLIC_DOMAIN ?? process.env.VERCEL_PROJECT_PRODUCTION_URL
export const SITIO = dominio ? `https://${dominio}` : 'https://amediasno-production.up.railway.app'

/** Vista previa al compartir un enlace. El título y la descripción salen de cada página. */
export const tarjeta = (imagen = { url: '/la-chilinga/compartir.jpg', width: 1200, height: 630, alt: 'La Chilinga por A Medias No' }): Metadata => ({
  openGraph: { type: 'website', locale: 'es_AR', siteName: 'A Medias No', images: [imagen] },
  twitter: { card: 'summary_large_image' },
})
