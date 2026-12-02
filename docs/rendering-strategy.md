# Rendering strategy: CSR SPA vs SSR vs SSG

**Decision proposal:** retain CSR as the default and introduce SSR and SSG as optional opt-in capabilities. SSR and SPA are not opposites: SSR can serve the first document while spa-router handles subsequent client-side navigation.

| Dimension | CSR SPA | SSR + hydration | SSG + optional hydration |
|---|---|---|---|
| Initial content | Depends on JS/data | HTML from server | Prebuilt HTML |
| SEO | Search engine JS execution may be needed | Content visible in initial HTML | Content visible in initial HTML |
| TTFB | Often low for static shell | Can increase due to server rendering | Usually low with CDN |
| FCP/LCP | Can be delayed by JS/data | Often improves content visibility; measure | Often strong for cacheable content |
| Interactivity | After client app boot | After relevant hydration | After relevant hydration |
| Server costs | Static hosting + APIs | Per-request render cost/cache complexity | Build-time cost + CDN |
| Fresh personalization | API-driven | Can render personalized HTML; private caching required | Usually requires client data |
| Complexity | Lower | Higher: dual runtime, hydration, mismatches | Build/invalidation complexity |
| No-JS content | Often limited | Readable HTML; functionality varies | Readable HTML; functionality varies |

## Practical routing recommendation
- Public documentation, course landing pages, catalog descriptions: **SSG first**, SSR only if request-specific freshness or personalization is needed.
- Authenticated dashboard, admin UI, Web IDE, presentation editor: **CSR first**; SSR only after measurements prove value.
- Mixed applications: allow **per-route render mode**, but require coherent navigation/fallback semantics.
- Forms: prefer native HTML semantics and progressive enhancement where feasible.

## Why SSR might not be worth it
SSR adds request CPU, server deployment and observability, duplicated server/client concerns, serialized state security risks, hydration mismatch and more complicated caching. It does not automatically improve INP or total JS. A static CSR shell with good caching and API latency may outperform poorly implemented SSR.

## Decision gates
1. Identify a real route where initial HTML/SEO or perceived latency matters.
2. Benchmark CSR against SSG first if content is public and cacheable.
3. Add SSR only where SSG cannot meet freshness or request-specific requirements.
4. Measure TTFB, FCP, LCP, INP, JS execution, server costs and correctness.
5. Keep opt-out/CSR fallback and document unsupported DOM-only routes.

This is a proposed decision, not an assertion that SSR exists today.
