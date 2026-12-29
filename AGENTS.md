# Laravel for Rust Application

This is a full-stack Laravel for Rust application with an Inertia + React + TypeScript + Tailwind frontend.

## Project Layout

- `src/app.rs` — Application configuration (`Application::configure()`), migrations, auth, routing, and middleware.
- `src/routes/` — Route definitions (`web.rs`, `api.rs`, `channels.rs`).
- `src/http/handlers/` — Request handlers organized by resource.
- `src/http/middleware/` — Application middleware (including `HandleInertiaRequests`).
- `src/models/` — Database models and factories.
- `src/config/` — Application configuration structs.
- `src/console/` — Console commands.
- `src/events/` & `src/listeners/` — Application events and listeners.
- `database/migrations/` — SQL migrations.
- `resources/js/pages/` — Inertia React page components.
- `tests/` — Feature and direct component tests (`#[laravel::test]`).

## Commands

- Run tests: `cargo test` (filter by name, e.g. `cargo test posts`)
- Run app commands: `laravel <command>` (e.g. `laravel route:list`, `laravel list`, `laravel migrate`), or `cargo run -- <command>` if the `laravel` CLI is not installed
- Lint Rust: `cargo clippy --all-targets`
- Format Rust: `cargo fmt`
- Typecheck frontend: `bun run types:check`
- Test frontend: `bun run test`
- Lint/format frontend: `bun run check` / `bun run check:fix`
- Build frontend assets: `bun run build` (or `bun run build:ssr` for SSR)

## Conventions

- Check the installed framework docs first. Never guess Laravel for Rust APIs from Laravel PHP or other Rust frameworks—use the `writing-laravel-rust-apps` skill to locate and read the exact Markdown docs for the installed `laravel-rust` version.
- Check sibling files before adding new code and match the application's existing patterns. Be disciplined about creating new folders—organize cleanly by domain, keep a model's factory and policy in the same file as the model, and group small sets of events or listeners together rather than splitting every type into its own file.
- Keep handlers lean and resource-oriented, using standard CRUD actions (`index`, `show`, `create`, `store`, `edit`, `update`, `destroy`). When an operation doesn't fit those verbs, create a focused sub-resource handler module rather than adding custom verb functions to an existing resource.
- Write expressive, direct, idiomatic Rust. Favor clear domain names, short cohesive functions, and shallow structure over layers of indirection (no speculative repositories or abstract wrappers). Use comments sparingly—only for a non-obvious *why*, never to narrate what the code does.
- Keep tests straightforward and focused on app behavior. Write HTTP feature tests (`app.get`, `app.post`, etc.) with subsystem fakes (`queue::fake`, `mail::fake`, etc.), and test jobs, listeners, and scheduled logic directly in their own test files. Verify changes with real tests rather than throwaway scripts, and do not test framework behavior itself.

## Reglas de diseño

Aplican a toda interfaz nueva o modificada (úsalas junto con el skill `frontend-design`).

### Bordes redondeados y formas

- Usa radios distintos según el tamaño del componente (más grande, más radio).
- El radio de un elemento interior sale del radio del exterior menos el espaciado entre ambos.
- No pongas forma de cápsula a todos los botones y etiquetas.
- Mantén el mismo radio en los componentes del mismo tipo.

### Espaciado y márgenes

- Prioriza esta escala en píxeles: 4, 8, 12, 16, 24, 32, 48.
- El espaciado dentro de un grupo es menor que el espaciado entre grupos.
- El texto nunca queda pegado a los bordes de una tarjeta.
- Evita espacios en blanco grandes que no cumplan una función.

### Alineación y estructura

- Alinea de forma estricta títulos, texto, iconos y botones.
- Unifica tamaño y grosor de los iconos, y el espaciado entre letras.
- Distingue los niveles del menú con sangrías.
- No conviertas todo el contenido en tarjetas del mismo tamaño.

### Tipografía y jerarquía

- Cada zona tiene un punto de atención visual claro.
- No pongas todo el texto en negrita a la vez.
- Atenúa el texto secundario, pero debe seguir siendo claramente legible (contraste suficiente).
- Destaca las cifras clave y alinéalas igual en todas las pantallas.

### Color y decoración

- No uses por defecto degradados azul-violeta ni efectos de resplandor.
- No pongas fondo de color a todos los iconos.
- Evita tarjetas dentro de tarjetas y bordes repetidos.
- Usa sombras suaves y naturales; nunca sombras pesadas.
- No distingas estados solo por el color: añade icono o texto.

### Identidad del producto

- Evita las plantillas de página idénticas entre sí.
- Decide el estilo según el uso del producto (aquí: finanzas personales, claridad antes que adorno).
- Usa contenido real; no inventes datos ni funciones.
- Mantén la coherencia de marca, tipografía y estilo de interacción.

## Skills

Load the relevant skill under `.agents/skills/` when working on these areas:

- `writing-laravel-rust-apps` — Locating version-matched framework docs, application structure, resource handlers, action functions, and Rust style.
- `database-and-models` — Models, typed queries, relationships, forward-only migrations, schema builder, and factories.
- `validation-and-input` — Typed request bodies (`Valid<T>`), query structs (`Query<T>`), authorization hooks, and custom rules.
- `auth-and-authorization` — Session/request authentication, auth pages, `#[policy]` structs, and permission checks.
- `queues-and-workflows` — Queued jobs, durable workflows, events, listeners, and scheduled tasks.
- `testing-laravel-rust-apps` — Writing feature tests, database/factory/seeder setup, faking subsystems, and testing jobs and scheduled code directly.
- `inertia-frontend` — Building Inertia v3 + React + TypeScript pages, forms, shared props, and Vite Plus assets.
- `frontend-design` — Visual design direction, typography, and polish when building or reviewing UI (use together with `inertia-frontend`).
- `upgrading-laravel-rust` — Upgrading the `laravel-rust` crate and applying its upgrade guide.
