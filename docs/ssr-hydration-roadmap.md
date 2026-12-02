# SSR, Hydration and SSG — Architecture RFC and implementation roadmap

Status: **Proposed / documentation only**. No runtime behavior or public API has changed.
Related: [Glossary](./ssr-hydration-glossary.md) · [Rendering strategy decision](./rendering-strategy.md).

## Motivation and scope
spa-toolkit currently provides independent browser-oriented packages: `@chepchik/spa-router` (Router, defineRoutes, PageModule, loaders, guards, layouts, QueryCache), `@chepchik/dom-template` (mountTemplate, typed refs, components, lifecycle) and `@chepchik/bind-form` (form binding and validation). The existing PageModule.render(container, data, ctx) is DOM-dependent; mountTemplate consumes trusted HTML and does not sanitize it. Do not imply these packages already implement SSR or hydration.

**Goal:** optional first-request server rendering with safe hydration and subsequent SPA navigation, while preserving the standalone, dependency-free browser packages and existing CSR APIs. Support SSG where routes are statically renderable. No React/Vue dependency, virtual DOM, or mandatory server dependency.

**Non-goals for v1:** resumability, streaming, full framework compatibility, automatic islands, generic server actions, production-ready SSR for arbitrary existing DOM-only PageModule implementations.

## Design principles and boundaries
1. **No breaking changes:** existing `new Router(routes, root, names)`, `router.start()`, `PageModule.render`, `mountTemplate`, and `createForm` remain valid for CSR.
2. **Explicit capabilities:** routes/templates opt in to SSR; DOM-only routes stay CSR-only or use documented client-only boundaries. Never pretend a browser render function can run on Node.
3. **Framework-agnostic core:** route matching, data loading, response semantics and snapshot format must not import a specific UI renderer. Adapter support is explicit, not a claim of automatic React/Vue compatibility.
4. **Environment separation:** server entry cannot access window/document/HTMLElement; browser entry cannot import Node APIs. Keep exports and bundles separated.
5. **Request isolation:** per-request context and cache, no global user-specific state.
6. **Deterministic contract:** stable route identity, template markers, escaping, snapshot version and mismatch behavior must be specified before hydration implementation.

## Proposed package boundaries (names provisional)
- `spa-router`: extract pure route matching, URL parsing and route identity; add server-side loader/guard execution and an optional hydration-aware startup hook. Preserve CSR behavior.
- `dom-template`: add an opt-in isomorphic template representation and adapter with `renderToString`, `mount`, `hydrate`. Existing raw HTML `mountTemplate` remains browser-only and trusted-input-only.
- `bind-form`: optional `hydrateForm` to attach to existing SSR form nodes without losing user input, focus or browser-native submit semantics.
- `spa-server` (new optional package): request-to-response orchestration, status/redirect handling, HTML document assembly, secure snapshot embedding, adapter interfaces; start with a minimal Node integration and keep core web-standard where practical.

### Candidate interfaces — illustrative, NOT implemented
```ts
interface RendererAdapter<View> {
  renderToString(view: View, context: ServerRenderContext): Promise<string> | string;
  mount(view: View, container: Element): Dispose;
  hydrate(view: View, container: Element, options: HydrationOptions): Dispose;
}
interface HydrationSnapshot {
  version: 1;
  buildId: string;
  routeId: string;
  url: string;
  data: unknown; // only explicitly client-safe data
  cache?: unknown;
}
type RenderMode = "csr" | "ssr" | "ssg";
```
The current `PageModule.render(container, data, ctx)` is **not** replaced. Evaluate an opt-in `definePage({ loader, template, setup })` or a parallel `ServerPageModule` through an RFC and compatibility tests before choosing a public signature. The server-side template must not access DOM APIs. `setup` runs only on the client.

## End-to-end lifecycle
1. **HTTP request:** resolve URL, route and nested layouts; evaluate guards with server request context. Model redirects, 404, 403 and 500 explicitly; avoid leaking private data via status or payload.
2. **Data:** create a request-scoped QueryCache; execute loaders with abort signal, authorization and bounded timeouts. Separate server-only secrets from client-safe loader results.
3. **Render:** adapter generates escaped HTML and deterministic markers. Build the document with stable build/version identifiers.
4. **Serialize:** encode only allowlisted snapshot fields; escape `<`, script-ending sequences and unsafe Unicode for HTML embedding. Never serialize auth tokens, server-only credentials or unfiltered cache entries.
5. **Browser startup:** validate snapshot schema/buildId/route/url; restore safe cache entries; adopt existing DOM nodes and attach events. Hydration must not replace the root or rerun fresh loaders immediately.
6. **Navigation:** subsequent transitions use the current SPA router and its cancellation/cache semantics; dispose handlers on route changes.
7. **Mismatch:** in development report marker/path diagnostics; in production use a bounded fallback to client render for the affected boundary or full root if unavoidable. Preserve focus/input where feasible; never silently leave a half-hydrated interactive UI.

## Milestones (each is an independently reviewable PR)
### M0 — Baseline and decision records (P0)
- Audit actual exports, route resolution, loader/guard signatures, nested layout behavior, QueryCache key/TTL, DOM template refs and form lifecycle.
- Record compatibility matrix (Node/browser, ESM, TS, existing apps) and ADRs for renderer contract, marker format and snapshot version.
- **Acceptance:** approved API sketches, no claim of SSR support, runnable baseline tests and explicit unsupported cases.

### M1 — Pure routing and server execution (P0)
- Extract DOM-independent matching/params/URL semantics without changing CSR observable behavior.
- Implement request-scoped loader/guard execution with abort, redirect, 404, error propagation and nested layout ordering.
- **Acceptance:** server tests run with no `window`/`document`; CSR route tests unchanged; concurrent requests never share user data.

### M2 — Isomorphic templates and safe SSR (P0)
- Specify typed template representation, text/attribute/URL escaping, trusted HTML escape hatch and deterministic dynamic markers.
- Add `renderToString` for opted-in templates; keep legacy `mountTemplate` semantics unchanged.
- **Acceptance:** XSS payload tests, escaping/context tests, nested templates, stable output across runs, no DOM globals on server.

### M3 — DOM adoption and hydration (P0)
- Implement marker validation, node adoption, typed refs, event binding and disposal. No duplicate root replacement.
- Document mismatch diagnostics/recovery and version mismatch fallback.
- **Acceptance:** DOM identity preserved; exactly one event handler; cleanup works; focus/input preserved for supported scenarios; mismatch tests pass.

### M4 — Cache snapshot and router handoff (P0)
- Add versioned, bounded `dehydrate/rehydrate` behavior for allowlisted QueryCache entries; preserve freshness timestamps and key semantics.
- Prevent duplicate initial loader calls and reconcile pending navigations/aborts.
- **Acceptance:** no duplicate fetch on fresh snapshot; stale entries revalidate according to policy; no cross-request data leak; race tests for navigation during hydration.

### M5 — Optional server adapter, SSG and example (P1)
- Add `spa-server` HTTP adapter and build-time static generation for eligible routes. Integrate one opt-in page into `examples/oop-tasklist` without migrating every route.
- **Acceptance:** direct URL refresh, 404/redirect/status, initial HTML without JS, hydration and client navigation all verified; legacy CSR example still works.

### M6 — Progressive forms and hardening (P1)
- Attach bind-form to existing form controls without overwriting pre-hydration edits; retain native form semantics and accessible errors.
- **Acceptance:** typing/submitting before and after hydration, validation, cleanup, duplicate submit prevention, CSP tests.

### M7 — Selective hydration / islands (P2; separate RFC)
- Explore `load`, `idle`, `visible`, `interaction`, `never`; define event replay and boundaries.
- **Acceptance:** no lost first interaction, deterministic lazy activation, measurable reduction in initial JS work.

### M8 — Streaming / resumability (research only)
- Evaluate streaming and deferred data only after deterministic SSR/hydration; resumability requires explicit serializable continuation semantics, not merely cache restoration.
- **Acceptance:** separate benchmarks and design approval; no premature API promise.

## Test strategy and performance gates
- **Contract tests:** server/client template parity, HTML parser normalization, nested layouts, params, redirects, not-found, guard ordering.
- **Security:** context-aware XSS, CSP, unsafe raw HTML, malicious snapshot strings, per-request isolation, private cache serialization, resource limits.
- **Browser-level races:** navigation before/during hydration, aborted loaders, stale cache, double start, first-click event, pre-hydration typing, cleanup.
- **Compatibility:** legacy CSR applications and package independence.
- **Metrics:** compare CSR, SSR+hydration and SSG on representative public and interactive routes; record TTFB, FCP, LCP, INP, total JS, hydration CPU, server CPU/memory and cache hit ratio on identical device/network profiles. Do not promise universal SSR speedups.

## Open decisions
- Which exact opt-in page interface best preserves PageModule compatibility?
- Should the renderer representation use tagged templates, compiled templates or a structured AST?
- How to encode stable markers across dynamic lists, keyed updates and nested layouts?
- Which cache values may be serialized and what is the invalidation/build mismatch policy?
- Is SSG sufficient for the first real-world use case, avoiding server operations entirely?

## Definition of done for this planning PR
Architecture, milestones, acceptance tests, security boundaries, glossary and CSR/SSR/SSG decision guidance are documented. **No code implementation is included.**
