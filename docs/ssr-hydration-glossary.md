# SSR / Hydration glossary (legend)

Definitions are scoped to spa-toolkit. Terms labelled *proposed* are not implemented capabilities.

| Term | Definition | Implication for spa-toolkit |
|---|---|---|
| SPA | Single Page Application: client-side transitions update a loaded document without a full navigation. | Existing spa-router focus. |
| CSR | Client-Side Rendering: browser JS builds the view. | Current default; works with static hosting. |
| SSR | Server-Side Rendering: server generates initial HTML per request (or through caching). | Proposed optional first render. |
| SSG | Static Site Generation: HTML generated at build/deploy time. | Proposed for public/static routes. |
| Hydration | Client attaches application state/handlers to already-rendered HTML. | Must adopt existing DOM rather than replace it. |
| DOM adoption | Reusing server-generated nodes as client runtime nodes. | Requires deterministic refs/markers. |
| Resumability | Continuing serialized execution semantics without rerunning the full component setup tree. | Research only; not equivalent to hydration or cache restoration. |
| Selective hydration | Hydrating only selected interactive boundaries. | Later optional optimization. |
| Islands architecture | Static HTML with independently activated interactive regions. | Possible future mode. |
| Progressive enhancement | Base HTML/forms/links work before JS; JS improves behavior. | Useful for forms and public pages. |
| Framework-agnostic | Core contracts do not require a specific UI framework. | Does **not** mean all frameworks work automatically. |
| Renderer adapter | Interface bridging routing/data lifecycle to HTML generation and browser activation. | Proposed decoupling point. |
| Isomorphic / universal | Code can execute in browser and server without environment-specific globals. | Route matching/template model should be universal. |
| Server runtime | Request handling, guards/loaders, rendering and HTTP response orchestration. | Proposed separate optional package. |
| PageModule | Existing spa-router page contract with DOM-oriented render. | Remains supported for CSR. |
| Loader | Route-specific data retrieval before rendering. | Must support server context and client navigation. |
| Guard | Route access/redirect decision. | Must run with correct authorization context. |
| Nested layout | Parent view wrapping child route view. | Needs consistent SSR/hydration ordering. |
| QueryCache | Existing router cache for loader/query data. | Candidate for scoped SSR snapshot support. |
| Dehydrate | Serialize an allowlisted subset of server state to a transport-safe snapshot. | Proposed; not equivalent to HTML rendering. |
| Rehydrate (cache) | Restore serialized cache state in browser. | Distinct from DOM hydration. |
| Hydration payload / snapshot | Versioned client-safe route and cache data embedded/transferred with HTML. | Never contain secrets or unfiltered user data. |
| Hydration mismatch | Server DOM differs from client expectations. | Requires diagnostics and bounded recovery. |
| Stable marker / hydration ID | Deterministic identifier locating a dynamic DOM region. | Essential for reliable node adoption. |
| Deterministic rendering | Same inputs and contract yield compatible server/client structure. | Avoid random IDs/time-dependent output. |
| TTFB | Time to First Byte: latency before response starts. | SSR may increase it. |
| FCP | First Contentful Paint: time until first visible content. | SSR may improve it. |
| LCP | Largest Contentful Paint: largest visible content element render timing. | Measure, do not assume improvement. |
| INP | Interaction to Next Paint: responsiveness metric. | Hydration CPU can affect it. |
| SEO | Search engine optimization. | Server-rendered content can simplify indexing. |
| Streaming SSR | Server sends HTML progressively instead of waiting for full completion. | Deferred to later stage. |
| Deferred data | Data allowed to resolve after initial shell render. | Requires explicit boundaries and error handling. |
| SWR | Stale-While-Revalidate: show cached data while refreshing in background. | Preserve QueryCache freshness semantics. |
| AbortSignal | Standard cancellation signal for async work. | Avoid stale loader responses and races. |
| Race condition | Outcome depends on timing/order of concurrent operations. | Test hydration vs navigation and aborts. |
| XSS | Cross-Site Scripting: untrusted content executes as code in page context. | Escape templates and snapshot serialization. |
| CSP | Content Security Policy: browser restrictions on script/resource execution. | Avoid unsafe inline script assumptions. |
| Request isolation | State and caches from one HTTP request cannot leak into another. | Critical for personalized SSR. |
| Render mode | Explicit choice between CSR, SSR and SSG. | Proposed per-app or per-route capability. |
| Breaking change | Change invalidating existing supported API/behavior. | Avoid in initial SSR work. |
| RFC | Request for Comments: design proposal for review. | This document is an RFC, not implementation. |
| ADR | Architecture Decision Record: recorded choice with alternatives and rationale. | Use for template and snapshot contracts. |
| P0 / P1 / P2 | Critical foundation / next important capability / optional later enhancement. | Roadmap priorities, not delivery dates. |
