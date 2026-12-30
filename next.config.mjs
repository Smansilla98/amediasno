// Headers de seguridad para producción. En desarrollo no se aplican porque el
// preview de v0 muestra la app dentro de un iframe.
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
]

// Los prototipos de La Chilinga son HTML sueltos que abren archivos de terceros, en el mismo dominio que el panel.
// `sandbox` sin allow-same-origin les da un origen aparte: aunque un archivo cuele código, no ve la sesión ni el panel.
const toolHeaders = [
  // El estudio se muestra dentro de /la-chilinga/estudio: sólo este sitio puede enmarcarlo.
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Content-Security-Policy', value: "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src data: blob:; form-action 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; sandbox allow-scripts allow-downloads allow-modals" },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  async redirects() {
    // Los dos prototipos con los que nació el proyecto: la colección y el estudio los reemplazan, con los moldes cosidos.
    return [
      { source: '/la-chilinga/herramientas/coleccion.html', destination: '/la-chilinga#coleccion', permanent: false },
      { source: '/la-chilinga/herramientas/creador.html', destination: '/la-chilinga/estudio', permanent: false },
      // El estudio se usa dentro de su página, que pide los datos de contacto: abierto suelto, lleva ahí.
      { source: '/la-chilinga/herramientas/estudio.html', has: [{ type: 'header', key: 'sec-fetch-dest', value: 'document' }], destination: '/la-chilinga/estudio', permanent: false },
    ]
  },
  async headers() {
    return [
      ...(process.env.NODE_ENV === 'production' ? [{ source: '/:path*', headers: securityHeaders }] : []),
      { source: '/la-chilinga/herramientas/:path*', headers: toolHeaders },
      { source: '/la-chilinga/fuentes/:path*', headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }] },
      { source: '/la-chilinga/:carpeta(modelos|marca|fuentes|draco|fotos)/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
    ]
  },
}

export default nextConfig
