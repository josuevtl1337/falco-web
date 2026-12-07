# Falco Web

Sitio de Falco, café de especialidad en Iriondo 2153, Santo Tomé (Santa Fe, Argentina).
Publicado en `falcocafe.com.ar` (sitio) y `admin.falcocafe.com.ar` (admin), todo en Cloudflare.
No es un e-commerce: el pedido se arma en el sitio, se confirma por WhatsApp y se retira en el local.
Proyecto 100 % independiente de `falco-app` (el POS del local): ni su base ni su Supabase.

## Contexto

- `HANDOFF.md`: qué es Falco, el diseño "La Cueva × Persona", la paleta, las decisiones y cómo
  trabajar con el dueño.
- `SCOPE.md`: alcance, modelo de datos y reglas de negocio (horario, pedido, tolva).
- `docs/superpowers/notes/2026-09-21-como-revisar.md`: cómo correr y revisar los tests, y las
  trampas ya verificadas (zona horaria, caché de Vite, tipografías).
- `docs/superpowers/notes/2026-09-24-levantar-en-windows.md`: puesta en marcha en Windows.
- `docs/guia-cloudflare.md`: cuentas, Access, secretos y variables del deploy.

Esos documentos son de septiembre de 2026 y el proyecto siguió. **Si contradicen al código o a
este archivo, valen el código y este archivo.** Lo que cambió desde entonces:

- **Carta:** ya no es el PDF. `/carta` es la carta en la web (categorías, buscador, fotos, modo
  claro tipo papel), cargada desde el admin (tablas `menu_categories` y `menu_items`). Si la carta
  del admin está vacía, `/carta` sigue redirigiendo al PDF para que no se rompan los QR.
- **Home:** abierto/cerrado, título, accesos a la carta, la tienda y dónde estamos, tarjeta del
  café en tolva y, en la compu, la última publicación de Instagram (se carga en Ajustes). Sin
  publicación, se ve la vitrina. Ya no hay caja de diálogo de la misión, ticker ni molino.
- **Ficha de café:** sobre fondo papel, con sello del tostadero, puntaje SCA opcional y las notas
  de cata como etiquetas.
- **Métricas:** Cloudflare Web Analytics (`CF_BEACON_TOKEN`) y Microsoft Clarity (`CLARITY_ID`
  en `apps/site/wrangler.jsonc`, no es secreto; sólo se carga en producción). Los eventos de los
  botones salen de `apps/site/src/scripts/eventos.ts`. **No es Umami**, aunque `SCOPE.md` lo diga.
  Nunca mandar el nombre ni el comentario del pedido.
- **Horario:** todos los días de 17 a 21 (migración 0006). Se edita desde Horarios en el admin.
- **Falco FM** quedó afuera. No diseñarlo ni codearlo hasta que el dueño lo pida.

## Stack

- Monorepo npm con workspaces. Node >= 22.12. TypeScript, Astro 7, Vitest.
- `apps/site`: sitio público (Astro con SSR en Cloudflare Workers; islas de React sólo donde hay
  interacción, como `islands/OpenNow.tsx`). El resto del JS del cliente va en `src/scripts/`.
- `apps/admin`: panel (Astro en Workers, todo SSR). Login con Cloudflare Access; el JWT se valida
  en `src/auth.ts` con `jose`.
- `packages/db`: migraciones D1 (`migrations/`), consultas (`src/queries.ts`), escrituras
  (`src/mutations.ts`), validaciones zod (`src/schemas.ts`), seed local (`seed/seed.sql`).
- `packages/domain`: lógica pura sin dependencias de Cloudflare: abierto ahora, pedido,
  vencimiento, código F-XXXX, mensaje de WhatsApp.
- `packages/ui`: tokens de diseño (`tokens.css` / `tokens.ts`) y el pentágono de cata.
- Base: D1 (`falco`). Fotos: R2 (`falco-photos`, binding `PHOTOS`), servidas por
  `apps/site/src/pages/fotos/[...key].ts`. **El sitio sólo lee de la base; el admin es el único
  que escribe.**
- `design/`: wireframes y marca. `design/persona/wireframes.html` se genera con
  `python3 build_wf.py` (desde `design/persona`); no se edita a mano.

## Comandos

Desde la raíz:

```bash
npm install
npm test                                   # todos los workspaces
npm run typecheck                          # incluye wrangler types + astro check
npm run db:reset --workspace @falco/site   # base local desde cero: migraciones + seed
npm run db:migrate --workspace @falco/site # aplica migraciones nuevas sin borrar datos
npm run dev --workspace @falco/site        # http://localhost:4321
npm run dev --workspace @falco/admin       # http://localhost:4322
```

- Un archivo puntual: `cd packages/domain && npx vitest run order-storage`, o por el texto del
  test: `npx vitest run -t "vencimiento"` (los nombres de los tests están en español).
- **Si un filtro no matchea, vitest sale en verde con todo `skipped`.** Mirá el número de tests,
  no el color.
- Zona horaria: `TZ=Pacific/Kiritimati npm test --workspace @falco/domain` tiene que seguir en verde.
- El admin usa la misma base local que el sitio (`persistState` apunta a `../site/.wrangler/state`)
  y entra con `ADMIN_DEV_EMAIL`, en `apps/admin/.dev.vars` (copiar de `.dev.vars.example`).
- Para probar el Worker real (cabeceras de caché, bindings):
  `cd apps/site && npm run build && npx wrangler dev`.
- Wireframes por HTTP: la configuración `design` de `.claude/launch.json` (puerto 4173).

## Base de datos

- El sitio ya está en producción: **nunca editar una migración ya aplicada.** Cada cambio de
  esquema o de datos va en una migración nueva con el número siguiente
  (`packages/db/migrations/000N_nombre.sql`), y `packages/db/test/migrations.test.ts` la tiene
  que cubrir.
- Las migraciones de datos tienen que andar sobre una base vacía (no insertar nada si no hay
  filas que tocar), como la 0006.
- El deploy aplica las migraciones en producción antes de publicar.

## Deploy

- Cada push a `main` corre `.github/workflows/deploy.yml`: tests y typecheck → migraciones D1 →
  sitio → admin. Si un paso falla, lo publicado queda como estaba.
- `ci.yml` corre tests y typecheck en cada PR y en cada push a otras ramas.
- `backup.yml`: backup semanal de D1 a R2.
- En el repo `database_id` es `"local"`; el deploy lo reemplaza por el de producción.
- Nunca publicar a mano con `wrangler deploy` ni correr nada `--remote` contra la base de
  producción salvo que el dueño lo pida.

## Reglas

- Textos que ve el usuario en español rioplatense (voseo), para gente que recién conoce el café de
  especialidad: nada de jerga sin explicar. Código, tablas y rutas en inglés.
- "Abierto ahora" siempre con la hora de America/Argentina/Buenos_Aires, nunca la del
  dispositivo. Los feriados (`special_days`) pisan a la semana.
- En el pedido, las palabras son "confirmar" y "no está reservado". Nunca "comprado", "listo" ni
  "pedido hecho" antes de que Falco responda. Máximo 2 unidades por producto; los precios salen
  siempre de la base.
- Celular primero. Toques de 44 px como mínimo, contraste AA, respetar `prefers-reduced-motion`.
  Tipografías servidas desde el sitio, nunca Google Fonts.
- Los `@import` de fuentes en CSS apuntan a un archivo (`.../wght.css`), no al paquete pelado:
  en Windows falla.
- Nada de rojo, ni verde ni el naranja `#E8873A` como color principal. La paleta está en
  `HANDOFF.md` y en `packages/ui/src/tokens.css`.
- La mascota es un murciélago, no un halcón. Los arcanos del tarot están descartados del todo.
- Fotos: WebP, máximo 1600 px de lado, achicadas en el navegador del admin antes de subir.
- Lógica nueva con su test. Antes de dar un test por bueno, romper lo que protege y verlo en rojo.
- Ante un cambio visual, mirarlo en el navegador a 375 px y en la compu, y mostrarlo con una
  captura en vez de describirlo. Si el CSS no cambia: `npx astro dev stop`, borrar
  `node_modules/.vite` y `.astro`, y recargar con `?v=2`.

## Cómo trabajar con el dueño

- Responder en español rioplatense, con tono cálido y directo.
- Cuando hacés una pregunta, frená y esperá la respuesta.
- Verificar antes de afirmar algo técnico o de precios.
- No tocar lo aprobado sin dejar una copia antes.
- Trabajar en una rama (`feat/...`, `fix/...`, `design/...`) y mergear por PR a `main`.
- Commits en español, con el área y lo que cambió en palabras simples
  (`Tienda: el riel anda solo también en el celular`), y un cuerpo que explique el porqué.
  **Sin atribución de IA** (ni `Co-Authored-By`).
