# @chepchik/spa-router — TypeScript client-side SPA router

English | [Русский](README.ru.md)

![coverage](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/Egortex/spa-toolkit/main/packages/spa-router/coverage-badge.json) ![size](https://img.shields.io/bundlephobia/minzip/@chepchik/spa-router)

A dependency-free, framework-independent client-side router for single-page applications. It combines History API navigation, typed routes, lazy-loaded pages, nested layouts, loaders, guards, query caching, prefetch, scroll restoration and View Transitions.

## Why use it?

Build an SPA with ordinary TypeScript modules and the browser DOM while the router handles navigation and the lifecycle of pages and layouts. Use only this package or combine it with the other [spa-toolkit packages](../../README.md).

## Installation

```sh
npm install @chepchik/spa-router
```

## Quick start

Add `<main id="app"></main>` to your HTML:

```ts
// main.ts
import { Router, defineRoutes } from "@chepchik/spa-router";
import type { RouteDefinition } from "@chepchik/spa-router";

const names = defineRoutes({ home: "/", task: "/tasks/:id" });
const routes: RouteDefinition[] = [
  { path: "/", load: () => import("./pages/home") },
  { path: "/tasks/:id", load: () => import("./pages/task") },
];
const app = document.querySelector<HTMLElement>("#app")!;
const router = new Router(routes, app, names);
router.start();

router.navigate("task", { id: 42 });
const url = router.route("task").href({ id: 42 });
```

```ts
// pages/task.ts
import type { PageModule } from "@chepchik/spa-router";

const page: PageModule = {
  render(container, _data, ctx) {
    container.textContent = "Task " + ctx.params.id;
  },
};
export default page;
```

Provide a `pages/home.ts` module too. Configure the web server to serve the SPA entry HTML for application routes, including direct visits and refreshes.

## Router API

`new Router(routes, container, names?)` accepts route definitions, an HTML container and an optional map from `defineRoutes`.

Pass `{ viewTransitions: false }` as the optional fourth constructor argument to disable View Transitions; the default remains enabled where supported.

- `start()` subscribes to browser events and renders the current route.
- `navigate(path, options?)` or `navigate(name, params, options?)` navigates. Options: `replace` replaces the current history entry; `state` supplies history state.
- `route(name).href(params)` builds a typed URL. `defineRoutes(map)` preserves route literal types; `buildRoutePath(path, params)` builds a URL without a router.
- `prefetch(path)` or `prefetch(name, params)` loads a page and its data ahead of navigation; prefetch failures are best-effort.
- `invalidate(key)` invalidates a declarative loader cache key.
- `onStatusChange(listener)` observes `idle`, `loading`, `success` and `error`; `onPhaseChange(listener)` observes detailed navigation events. Both return unsubscribe functions.

Internal same-origin links are intercepted, except handled events, modified/non-primary clicks, downloads, links with `data-no-router` and links with targets other than `_self`.

### Route definitions

A `RouteDefinition` has:

- `path`: path pattern such as `/tasks/:id`; `*` is the fallback.
- `load`: required function returning a dynamically imported page module.
- `layout`: optional layout loader or array of nested layout loaders. Reuse the same function reference across routes to retain shared layouts.
- `preload`: preload the route module after startup.
- `redirectTo`: redirect to another path.
- `errorBoundary`: route-level fallback, including page module load failures.

### Page modules and route context

A `PageModule<TData>` can define:

- `loader(ctx)` or `loader({ key, load, staleTime })`: load page data; declarative loaders use query cache.
- `guard(ctx)`: return a boolean or promise; on `false` the guard must perform any desired redirect itself.
- `skeleton(container)`: render temporary markup while uncached loader data is pending.
- `render(container, data, ctx)`: required renderer; may return a cleanup function.
- `errorBoundary(container, error, ctx)`: render a page-level error; may return cleanup.

`RouteContext` contains `path`, decoded `params`, `query` (`URLSearchParams`) and `signal` (`AbortSignal`). Pass `signal` to fetches so superseded navigations can be cancelled.

```ts
import { loader } from "@chepchik/spa-router";
import type { PageModule } from "@chepchik/spa-router";

interface User { id: string; name: string }
const page: PageModule<User> = {
  loader: loader({
    key: (ctx) => ["user", ctx.params.id],
    staleTime: 60_000,
    load: async (ctx) => {
      const response = await fetch("/api/users/" + ctx.params.id, { signal: ctx.signal });
      if (!response.ok) throw new Error("Failed to load user");
      return response.json() as Promise<User>;
    },
  }),
  render(container, user) { container.textContent = user.name; },
};
export default page;
```

### Layouts and navigation events

A `LayoutModule` provides `render(container, ctx)`, returning `{ outlet, update?, cleanup? }`. `outlet` hosts the next layout or page; `update(ctx)` is called when a retained layout receives navigation, and `cleanup()` runs on removal.

A phase event has `phase` and `navigation`. Phases are `resolve`, `guard`, `load`, `commit`, `transition`, `dispose`, `cancel`, `error` and `success`. `Navigation` contains `id`, `from`, `to`, `signal`, `params` and `search`.

## Query cache

```ts
import { query } from "@chepchik/spa-router";

const result = await query({
  key: ["settings"],
  staleTime: 30_000,
  loader: () => fetch("/api/settings").then((response) => response.json()),
});
console.log(result.data, result.state);
if (result.revalidation) {
  result.revalidation.then((fresh) => console.log(fresh));
}
```

`query({ key, loader, staleTime?, cache? })` returns `data`, `state` (`fresh`, `stale` or `expired`) and optional `revalidation`. Fresh data is reused; stale data is returned immediately and refreshed in the background; missing data is awaited. The default stale time is 30 seconds.

`QueryCache` provides `get(key, now?)`, `set(key, data, staleTime?, updatedAt?)`, `invalidate(key)`, `clear()` and `fetch(key, loader, staleTime)`. Concurrent fetches for the same key are deduplicated. `defaultQueryCache` is the shared cache for standalone queries; `serializeCacheKey(key)` deterministically serializes keys and rejects circular values. Cache entries contain `data`, `updatedAt` and `staleTime`; reads also expose `state`.

## Loader composition

- `parallel({ name: loader, ... })` runs loaders concurrently and returns results keyed by name. It also accepts loader functions as positional arguments.
- `sequential(...steps)` runs steps in order. Each receives `{ context, data }`, where `data` accumulates prior results.
- `defer(loader)` marks non-critical work for execution after the initial commit; `isDeferredValue(value)` detects the marker. A deferred value exposes `run()`.

## Other public exports

- `matchPath` matches route patterns; `PageCache` offers path-based `get`, `set`, `has` and `clear` with a configurable TTL.
- `LayoutChainManager` and `toLayoutChain` manage layout chains; `ScrollManager` handles scroll positions; `HoverPrefetcher`, `preloadCriticalRoutes` and `PREFETCH_HOVER_DELAY_MS` provide prefetch helpers.
- `runTransition` wraps updates using View Transitions when supported; reduced-motion preferences are respected.
- `isDeclarativeLoader` tests loader definitions; `toRouteContext` creates a context from a navigation; `createLinkedAbortController` links cancellation to a parent signal.
- Public types include `RouteParams`, `RouteContext`, `Navigation`, `NavigationPhase`, `NavigationPhaseEvent`, `NavigationStatus`, `PageLoader`, `DeclarativeLoader`, `PageModule`, `LayoutModule`, `LayoutLoader`, `LayoutRenderResult`, `RouteDefinition`, `NavigateOptions`, `ErrorBoundary`, `RenderResult`, `CacheKey`, `QueryOptions`, `QueryResult`, `Loader` and `DeferredValue`. See [source exports](src/index.ts) for the full list and signatures.

See the [Russian guide](README.ru.md) for detailed examples of layouts, guards, redirects, loader composition and error boundaries, and the [OOP Task List](../../examples/oop-tasklist/README.md) for a complete application.


### Low-level method reference

- `PageCache(ttlMs?)`: `get(key)` returns `{ data, stale }` or `undefined`; `set(key, data)` stores data; `has(key)` tests freshness; `clear()` removes entries.
- `matchPath(pattern, pathname)` returns decoded route params or `null`.
- `LayoutChainManager.commonPrefixLength(chain)` compares loaders; `lastOutlet(fallback)` returns the last outlet; `disposeAll(container?)` cleans up the chain; `mount(chain, common, ctx, promises, container, onUnmountTail, isActive)` mounts or reuses layouts.
- `ScrollManager.save(path)` records position; `restore(path, isPopState)` restores it for history navigation or scrolls to the top.
- `new HoverPrefetcher(onPrefetch).attach()` attaches hover listeners. `preloadCriticalRoutes(routes)` loads modules marked `preload`. `PREFETCH_HOVER_DELAY_MS` is 120 ms.
- `runTransition(update)` runs a DOM update with a View Transition when supported. `toLayoutChain(layout)` normalizes the layout to an array.
