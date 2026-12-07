# Falco Web

Sitio de Falco, café de especialidad en Iriondo 2153, Santo Tomé (Santa Fe).
Publicado en `falcocafe.com.ar` (sitio) y `admin.falcocafe.com.ar` (admin), todo en Cloudflare.
No es un e-commerce: el pedido se arma en el sitio, se confirma por WhatsApp y se retira en el local.

## Antes de hacer nada

Leé en este orden:

1. `HANDOFF.md`: qué es, diseño "La Cueva × Persona", paleta, decisiones y cómo trabajar con el dueño.
2. `SCOPE.md`: alcance, datos y reglas de negocio (horario, pedido, tolva).
3. La nota más reciente en `docs/superpowers/notes/` y el plan más reciente en `docs/superpowers/plans/`.

Si un documento contradice a otro, vale el más nuevo. Por ejemplo, las métricas son
Cloudflare Web Analytics (Plan 4), no Umami como dice `SCOPE.md`.

## Stack

- Monorepo npm con workspaces. Node >= 22.12.
- `apps/site`: sitio público (Astro, SSR en Cloudflare Workers, islas de React).
- `apps/admin`: panel (Astro en Workers). Login con Cloudflare Access.
- `packages/db`: esquema D1, migraciones, escrituras (`src/mutations.ts`), validaciones zod.
- `packages/domain`: lógica pura (horarios, pedido, mensaje de WhatsApp).
- `packages/ui`: tokens de diseño.
- Base: Cloudflare D1. Fotos: R2. El sitio solo lee de la base; el admin es el único que escribe.
- `design/`: wireframes y marca. `design/persona/wireframes.html` se genera con
  `python3 build_wf.py`; no se edita a mano.

## Comandos

```bash
npm install
npm test                                   # todos los workspaces
npm run typecheck
npm run db:reset --workspace @falco/site   # base local desde cero con el seed
npm run db:migrate --workspace @falco/site # aplicar migraciones nuevas sin perder datos
npm run dev --workspace @falco/site        # http://localhost:4321
npm run dev --workspace @falco/admin       # http://localhost:4322
```

En local el admin usa la misma base que el sitio y entra con `ADMIN_DEV_EMAIL`
(`apps/admin/.dev.vars`, copiar de `.dev.vars.example`).

## Deploy

- Cada push a `main` corre `.github/workflows/deploy.yml`: tests → migraciones D1 → sitio → admin.
- `ci.yml` corre tests y typecheck en PRs y ramas.
- `backup.yml`: backup semanal de D1 a R2.
- Nunca publicar a mano con `wrangler deploy` salvo que el dueño lo pida.
  Guía de las cuentas: `docs/guia-cloudflare.md`.

## Reglas

- Textos que ve el usuario en español rioplatense; código, tablas y rutas en inglés.
- "Abierto ahora" siempre con la hora de America/Argentina/Buenos_Aires, nunca la del dispositivo.
- En el pedido: nunca "comprado", "listo" ni "pedido hecho" antes de que Falco confirme.
- Celular primero, toques de 44 px como mínimo, contraste AA, respetar `prefers-reduced-motion`.
- Nada de rojo ni de verde como color principal. La mascota es un murciélago, no un halcón.
- Ante un cambio visual, mostrarlo (captura o wireframe) en vez de describirlo.
- No tocar lo aprobado sin dejar una copia antes.
- Trabajar en ramas y mergear por PR. Commits con conventional commits y **sin atribución de IA**
  (ni `Co-Authored-By`).
