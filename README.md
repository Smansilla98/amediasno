# A medias No · ventas y stock

Ventas, stock por talle, pedidos a fábrica, pagos y caja.

Next.js 16 (App Router) · React 19 · Tailwind 4 · Postgres con Drizzle · better-auth.

## Levantarlo

```bash
pnpm install
pnpm db:dev     # Postgres local sin Docker (queda corriendo; crea .env.local la primera vez)
pnpm dev        # en otra terminal → http://localhost:3000
```

Creá una cuenta desde `/sign-up`. Cada cuenta ve solo sus datos.

Para usar otra base, copiá `.env.example` a `.env.local`, completá
`DATABASE_URL` y corré `pnpm db:setup`: crea las tablas que falten y no toca las que ya existen.

Otros comandos: `pnpm typecheck`, `pnpm build`.

## Cómo está armado

- `app/actions/` — acciones del servidor, una por tema. Todas devuelven `{ ok, data } | { ok, error }`
  (`lib/session.ts`): en producción Next oculta el mensaje de los errores lanzados, así que los de
  validación viajan como resultado.
- `app/actions/workspace.ts` — trae todos los datos de la cuenta de una vez. `lib/view.ts` arma con
  eso lo que muestra cada pantalla (saldos, márgenes, tandas agrupadas, series por mes).
- `lib/inventory.ts` y `lib/stock.ts` — stock por talle, reservas de pedidos listos y
  entregas bajo bloqueo transaccional por cuenta (`lib/stock.ts` tiene las reglas de estado).
- `components/ui/modal.tsx` — la ventana modal (hoja desde abajo en el celular, centrada en
  escritorio) y `FormModal`, que maneja envío, estado y errores.
- `components/app/` — armazón, pantallas (`sections/`) y ventanas (`forms/`).
- `app/api/export/orders` — descarga de pedidos, clientes, catálogo, pagos, gastos, caja y tandas
  en Excel, CSV, PDF o JSON (`?tipo=…&format=…`).

Los importes se guardan en centavos. `toCents()` entiende `4500`, `4.500` y `4500,50`.


## Cómo se usa

Tres cosas separadas, cada una con su alta, baja y modificación:

| Pantalla | Qué es | Qué hace con el stock |
| --- | --- | --- |
| **Productos** | Lo que vendés: nombre, talles, costo, precio, tabla de medidas. | Al darlo de alta cargás cuántas unidades tenés de cada talle. |
| **Stock** | Lo que tenés en mano, por talle: en mano, reservado, disponible y en camino. | **Ingreso** suma unidades; **Corregir conteo** deja cada talle en lo que contaste. |
| **Ventas** | Lo que te compra cada cliente. | **Entregar ahora** descuenta; **Reservar** separa; **Queda pendiente** no toca nada. |
| **Pedidos a fábrica** | Lo que le encargás a la fábrica: reposición de stock, ventas pendientes o ambas. | **Recibir mercadería** suma todo al stock y reserva las ventas del pedido. |

Reglas:

- **Disponible = en mano − reservado.** Una venta solo usa unidades disponibles del mismo producto y talle.
- **Si hay stock, la venta se entrega en el momento.** El formulario lo sugiere solo cuando alcanza.
- **Si no hay stock, la venta queda Pendiente.** Desde su detalle se encarga a fábrica, o se entrega
  más adelante cuando entre mercadería.
- **Una venta En fábrica se puede entregar desde stock sin esperar.** Sale del pedido a fábrica y lo
  encargado para ella queda en ese pedido como reposición: la fábrica puede estar haciéndolo y, al
  recibirlo, entra libre al stock.
- **Quitar una venta del pedido a fábrica** (desde el detalle del pedido) también quita sus productos:
  sirve para corregir un encargo antes de mandarlo.
- **Recibir** se hace una sola vez. Si llegó algo distinto, corregilo con un conteo en Stock.
- Mientras una venta está **Pendiente** se pueden corregir sus productos, talles y precios.
- Un producto se puede **borrar** solo si nunca se usó; si no, se **archiva**. Un pedido a fábrica
  se puede borrar mientras no se recibió: sus ventas vuelven a Pendiente.
- Cancelar una venta libera su reserva (o devuelve las unidades, si ya se había entregado).
- Si una venta cancelada tenía pagos, **Registrar devolución** anota la plata devuelta: baja lo cobrado y
  saca el importe de la cuenta de Caja elegida.
- **Anular un pago** borra también su movimiento de Caja (quedan enlazados por `cash_movements.payment_id`).
- **Reportes** se puede ver por mes, año o fechas a elección. En **Mi cuenta** las descargas aceptan un rango.
- WhatsApp en clientes, proveedores, ventas y pedidos a fábrica: abre `wa.me` con el mensaje
  preparado; **no lo envía solo**.

### Cargar todo de una vez (Excel, Google Sheets o CSV)

**Productos → Importar planilla** (también en Stock, en Clientes y en el menú **Nuevo**):

1. **Descargar Excel** baja una plantilla con una columna por talle (hoja «Ejemplo» e
   «Instrucciones» incluidas).
2. Completala, o seleccioná las celdas de tu propia planilla con los títulos y **pegalas**. También
   se puede **subir** el `.xlsx` o `.csv`.
3. La vista previa marca cada producto como **Nuevo** o **Actualiza** y lista los errores por fila.
   No se importa nada hasta que no haya errores, y se importa todo o nada.

Columnas que entiende (no importa mayúsculas ni tildes): Producto, Categoría, Color, Precio, Costo y
una columna por talle (XS…4XL, XXL, números como 36/38, «Sin talle»). También sirve una fila por
talle con columnas **Talle** y **Stock**. Un producto con el mismo nombre y color que uno existente
se actualiza (precio, costo, categoría, talles nuevos) y su stock se **reemplaza** por el de la
planilla (conteo) o se **suma** (ingreso), según lo que elijas. Nunca baja de lo reservado.

Clientes: Nombre (y Apellido), Teléfono, Email, Notas. Los que ya están se saltean.

### Stock «Sin talle»

Instalaciones viejas guardaban stock sin talle. Aparece en Stock en amarillo («Asignale talle»).
Con **Corregir conteo** poné 0 en «Sin talle» y la cantidad real en cada talle. No se adivina la
distribución: eso podría entregar una prenda del talle equivocado.

## Deploy en Railway

1. En Railway, nuevo proyecto → **Deploy from GitHub repo** con este repositorio, y sumá un
   servicio **PostgreSQL** al mismo proyecto.
2. En el servicio web → **Variables**, cargá lo de [`.env.railway.example`](.env.railway.example):
   `DATABASE_URL=${{Postgres.DATABASE_URL}}`, `BETTER_AUTH_SECRET` (`openssl rand -hex 32`) y
   `BETTER_AUTH_URL` con la URL pública exacta (Settings → Networking → Generate Domain).
3. Entrá a la URL y **creá tu cuenta**: la primera cuenta se puede crear sola y después el registro
   se cierra (nadie más puede registrarse). Para sumar a alguien, poné `ALLOW_SIGNUP=true`, que se
   registre y volvé a sacarla. `ALLOW_SIGNUP=false` lo cierra siempre.
4. En el servicio Postgres activá **Backups**.
5. Listo: cada push a la rama configurada en Railway (Settings → Source) vuelve a desplegar.

Railway usa [`railway.toml`](railway.toml) → [`Dockerfile`](Dockerfile) → [`start.sh`](start.sh), que
espera a Postgres, aplica el esquema (idempotente, no borra datos) y arranca Next en `$PORT`.
El healthcheck es `/api/health` (responde 200 solo si la base contesta). **Start Command** y
**Pre-deploy Command** del dashboard deben quedar vacíos.

### Pasar los datos desde Neon/Vercel

Con la app vieja sin uso (para no perder ventas en el medio):

```bash
pg_dump --no-owner --no-acl "$URL_NEON" > respaldo.sql
psql "$URL_RAILWAY" < respaldo.sql   # sobre la base de Railway vacía
```

Después desplegá: `start.sh` aplica las migraciones nuevas sobre esos datos. Las cuentas y
contraseñas viajan en las tablas de better-auth; mantené el mismo `BETTER_AUTH_SECRET` si querés
conservar las sesiones abiertas (si no, solo hay que volver a ingresar).

### Actualizar una instalación existente

1. Respaldo de Postgres (`pg_dump`).
2. Desplegar. El esquema se aplica solo al arrancar (`pnpm db:setup` hace lo mismo a mano).
   Esta versión agrega `supplier_batches.order_id` y copia como líneas los productos de las ventas
   de tandas viejas; repetirlo no duplica nada.
3. Revisar en Stock si quedó algo «Sin talle» y clasificarlo con un conteo.

`products.requested_stock` ya no se usa: «En camino» se calcula desde los pedidos a fábrica abiertos.

### La Chilinga (sección pública)

`/la-chilinga` se ve sin iniciar sesión: muestra la colección en 3D, permite cambiar colores, dibujos, logos y
número, y descarga fotos, molde pintado y proyecto. No lee la base ni la sesión.
Los prototipos originales ya no se muestran: `coleccion.html` lleva a la colección, que tiene sus 17 prendas con los moldes
cosidos y su ficha («Cómo se hace», en `lib/la-chilinga/taller.ts`), y `creador.html` lleva al estudio. Los archivos siguen
en `public/la-chilinga/herramientas/`; las redirecciones están en `next.config.mjs`.

**Publicar y administrar.** Con la sesión del panel iniciada, el estudio muestra **Publicar**: se revisa la prenda en 3D,
se le pone nombre y precio, y aparece en la colección. `/la-chilinga/editar` administra todas las prendas (también las
que vienen en el código): datos, orden, ocultar, borrar o reabrir el diseño. Cualquier cuenta del panel puede hacerlo.
**Ocultar las que no están a la venta** propone dejar las marcadas «Ya se fabrica» y las que coinciden por nombre con un
producto activo del panel (`lib/la-chilinga/cruce.ts`), y deja corregir la lista antes de aplicar.

- Tablas `showcase_items` (datos; lo que está en `null` se hereda del código) y `showcase_files` (fotos, estampas y
  proyecto, en la base porque el disco de Railway se borra en cada deploy). Se leen en `lib/la-chilinga/publicadas.ts`,
  se publican por `app/la-chilinga/publicar/route.ts` y se editan en `app/actions/showcase.ts`.
- **Del 2D al 3D:** `estudio/modelo.js` elige el molde cosido que corresponde al corte y le pasa lo impreso en cm
  (`moldeDe`). Si el corte no tiene molde, `lib/la-chilinga/volumen.ts` infla la silueta del dibujo.
- **Telas del 3D:** `lib/la-chilinga/telas.ts` es el registro (trama, rugosidad, pelusa, brillo, arrugas, costuras); para
  sumar una tela alcanza con una línea ahí, con el mismo nombre que en `estudio/materiales.js`. `tejidos.ts` genera los
  mapas por código y arma el material. La tela viaja en `Diseno.tela`; si falta, se usa la habitual de la prenda.
- **Miniatura al compartir:** `lib/la-chilinga/compartir.ts`. La general es `public/la-chilinga/compartir.jpg` (1200 × 630);
  cada prenda visible usa su propia foto.
- **Todo arranca oculto**, también lo que viene en el código: una prenda se ve, con su precio, recién cuando se muestra desde
  el panel. El grupo «Hechas por A Medias No» del estudio aparece sólo con la sesión iniciada.

**Interesados.** Mirar es libre; para personalizar una prenda o entrar al estudio, una visita deja nombre y WhatsApp. Sus datos
y lo último que armó quedan en `/la-chilinga/interesados` (con sesión), en `showcase_contacts` y `showcase_interests`. El
navegador la recuerda con la cookie `chi_contacto`. Las visitas no tienen descargas.

**Capturas.** Ningún sitio puede impedir una captura de pantalla. `components/la-chilinga/escudo.tsx` pone la pantalla en negro
con los atajos de captura e impresión y cuando la ventana pierde el foco. En el celular el sistema no avisa: queda la marca
de agua con el nombre de quien mira. Quien administra no tiene ninguna de las dos.

`/la-chilinga/estudio` arma prendas desde cero, en 2D: calce, cuello, mangas, cierre, capucha, bolsillos, tela, colores y
gráficos, con bloques (sedes) y variantes, hoja de contacto, plano en cm, ficha y prompt para Gemini.

- **Hechas por A Medias No**, arriba del catálogo, carga las prendas que ya se fabrican como variante nueva. Están en
  `disenos.js`, con el logo y los dibujos (zigzag, franjas curvas, cuñas). La ficha y el prompt llevan marca
  (A Medias No) y cliente (La Chilinga).
- **Precios, talles y contacto** de la página pública están en `lib/la-chilinga/venta.ts`. Las tablas de talles se
  repiten en `disenos.js` (el estudio no se compila): si cambia una medida, hay que tocar los dos.
- Es HTML y JavaScript sin compilar, en `public/la-chilinga/herramientas/estudio/`: `catalogo.js` (prendas y opciones,
  en español e inglés), `geo.js` (siluetas y medidas), `materiales.js` (telas), `app.js` (edición) y `salida.js`
  (prompt, ficha, PDF, ZIP, abrir archivos). `datos.js` son las letras y los logos incrustados.
- Corre en un iframe aislado del panel, porque abre archivos de terceros. Todo lo que se abre pasa por `limpiarDoc`.
  El guardado lo hace la página que lo contiene (`components/la-chilinga/estudio-prendas.tsx`) en IndexedDB: queda en
  ese navegador, no en el servidor. Para pasarlo a otra máquina: Exportar → Guardar proyecto.
- El **pack del bloque** es un `.zip` con `pack.json` (se vuelve a abrir en el estudio), una carpeta por variante
  (`foto.png`, `plano.png`, `ficha.json`, `ficha.pdf`, `prompt.txt`) y los archivos originales en `archivos/`.
  `ficha.json` trae `bloque`, `variante`, `prenda` (`fit`, `cuello`, `mangas`, `cierre`, `capucha`, `bolsillos`…),
  `material`, `colores`, `medidas_cm` y `graficos` con archivo, ubicación, cm, escala, técnica y tinta: es lo que
  puede leer otro sistema.
- Las medidas del plano salen de un talle base calculado por `geo.js`, no de una moldería de taller.

- Productos: `lib/la-chilinga/coleccion.ts`. Paleta oficial (brief de identidad v3): `lib/la-chilinga/paleta.ts`,
  repetida como variables en `app/la-chilinga/la-chilinga.css`.
- Cómo se pinta la tela y el relieve de costuras, dobladillos y elásticos: `lib/la-chilinga/pintar.ts`.
- Letras en `public/la-chilinga/fuentes/`: Los Piojos y Chilinga Espalda (versiones propias) y Oswald.
- Modelos: `blender -b --python scripts/la-chilinga/prendas.py -- camiseta /tmp/modelos` (Blender 4.5, unos 5
  minutos por prenda; con `--rapido` al final, una prueba en menos de uno). Copiar el `.glb` a
  `public/la-chilinga/modelos/` y el `.json` a `lib/la-chilinga/moldes/`: van siempre juntos. Las medidas de
  cada molde, en cm, están al principio del script.
- Fotos del catálogo (Blender + la app corriendo): `python scripts/la-chilinga/fotos.py http://localhost:3000`.
  Repetirlo si cambian los modelos o la colección.

### Teléfonos para WhatsApp

Para Argentina aceptamos número con área (`11 5555 5555`), formato local con `0`/`15`
(`011 15 5555 5555`) o internacional (`+54 9 11 5555 5555`). Para otros países ingresar
`+código de país`. Un contacto que sea email, texto o un número incompleto no genera botón.

### Seguridad

- Registro cerrado después de la primera cuenta (ver arriba); se valida en la API, no solo en la página.
- Headers en producción: `X-Frame-Options`, `nosniff`, `Referrer-Policy`, HSTS; sin `X-Powered-By`.
- `pnpm audit --prod` sin vulnerabilidades: `xlsx` viene del CDN oficial de SheetJS (la versión de
  npm quedó sin parches) y `pnpm-workspace.yaml` fuerza versiones parcheadas de dependencias internas.
- Para actualizar Next: `pnpm add next@<versión>` y correr pruebas y build.
- Cada push a `main` y cada pull request corre tipos, pruebas, build y auditoría (`.github/workflows/ci.yml`).

### Pruebas de inventario

Se usa Bun solo como ejecutor de pruebas (`npx bun@1` alcanza, no hace falta instalarlo).
Prepará una base Postgres de pruebas con `DATABASE_URL=<base de pruebas> node scripts/db-setup.mjs`
(sin `.env.local` que apunte a otra base), luego:

```bash
TEST_DATABASE_URL='postgresql://usuario:clave@localhost:5432/base_pruebas' npx bun@1 test tests/inventory.test.ts
```

Las pruebas exigen `TEST_DATABASE_URL`; nunca usar producción. Usan un usuario sintético,
verifican las acciones reales sobre Postgres y limpian sus datos. Cubren concurrencia, rollback, importación de planillas,
reservas, talles, entrega desde stock de ventas en fábrica, pedidos de reposición y mixtos,
ingreso y conteo de stock, bajas, migración idempotente y WhatsApp.
`tests/` se excluye del typecheck/build de Next: es un runner Bun, no código de la aplicación.

Con Next y la base de desarrollo activos, `python tests/browser-smoke.py` (Playwright) recorre en
el navegador: producto con stock por talle, venta entregada en el momento, venta sin stock
encargada a fábrica, pedido de reposición, recepción y vista móvil. Crea datos sintéticos.
