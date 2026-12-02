# OOP Task List — vanilla TypeScript SPA example

English | [Русский](README.ru.md)

OOP Task List demonstrates how [spa-toolkit](../../README.md) packages work together in a single-page application: client-side routing, typed form validation and DOM components. It includes a task list, search, user pages, a form demo, authentication and an Express API.

## Why this example?

Use it to see how routes, loaders, forms and component cleanup fit together in a real project. Each `@chepchik/*` dependency uses `workspace:*`, so the example runs against the local packages in this repository. It is a demonstration, not a production authentication system.

## Run the application

Requires Node.js 22+ and the pnpm version specified in the root `package.json`. From the repository root:

```sh
pnpm install
pnpm --filter oop-tasklist-example run dev
```

Open http://localhost:5173. Vite proxies `/api` to the Express server on port 3001.

```sh
pnpm --filter oop-tasklist-example run build
pnpm --filter oop-tasklist-example run start
pnpm --filter oop-tasklist-example run typecheck
```

The production server is available at http://localhost:3001 after the build. To run the example with Docker, execute `docker compose up --build` in this directory. The demo login is `admin` / `admin`; its token is stored in `localStorage`.

## Pages

| Route | Purpose |
| --- | --- |
| `/`, `/about` | Load page content from the local API; About also reads the `ref` query parameter. |
| `/tasks` | Add, search, complete and delete tasks stored in `localStorage`. |
| `/form-demo` | Typed fields, input validation, asynchronous username check and simulated server errors. |
| `/users`, `/users/:id` | Shared users layout and user details loaded from JSONPlaceholder. |
| `/login`, `/profile` | Demo login and a profile protected by a route guard. |
| `*` | Not-found page. |

## Package APIs used in this example

This is a reference to the methods and properties **used by the example**. The complete package APIs, options and types are documented in the [router](../../packages/spa-router/README.md), [forms](../../packages/bind-form/README.md) and [DOM templates](../../packages/dom-template/README.md) READMEs.

### Router: `@chepchik/spa-router`

- `defineRoutes(map)` defines typed route names and paths. The example declares `namedRoutes` alongside the explicit `routes` array in [routes.ts](app/pages/routes.ts).
- `new Router(routes, container, namedRoutes)` creates the router. `start()` starts navigation; `navigate(name, params)` navigates to a named route; `route(name).href(params)` generates its URL. `onStatusChange(callback)` and `onPhaseChange(callback)` observe navigation.
- Route definitions use `path`, lazy `load`, `layout` (one loader or a chain), and `preload`. A page module can supply `loader(ctx)`, `guard(ctx)`, `skeleton(container)`, `render(container, data, ctx)` and `errorBoundary(container, error, ctx)`. A render function can return cleanup.
- `ctx.path`, `ctx.params`, `ctx.query` and `ctx.signal` provide the path, dynamic parameters, query parameters and navigation cancellation signal. Layout `render(container, ctx)` returns `outlet` and optionally `update(ctx)` and `cleanup()`.
- `loader({ key, staleTime, load })` defines cached page data loading. `query({ key, staleTime, loader })` retrieves cached data outside a page loader; its result provides `data` and optional `revalidation` for a background refresh. See the [user detail](app/pages/users/%5Bid%5D/index.page.ts) and [users layout](app/layouts/users/index.layout.ts).

### Forms: `@chepchik/bind-form`

- `createForm(form, options)` binds a real HTML form and returns a callable cleanup handle.
- The example uses `schema`, `errorElement`, `validateOn`, `errorMessages`, `onStateChange`, `onSubmit` and `resetOnSuccess`. Field rules include `type`, `required`, `pattern`, `minLength`, `maxLength`, `min`, `max`, `validate` and `async`; constraints use `{ value, message }`.
- `handle.getValues()` reads values, `setValue(field, value)` changes one field, `watch(field, callback)` subscribes to changes, `reset()` resets the form and `handle()` removes listeners.
- The form demo displays `isDirty`, `isSubmitting`, `touched`, `dirty`, `errors` and `formError` from the state callback. `FormSubmitError` maps the simulated server response using `errorMessages`. See [form demo](app/pages/form-demo/index.page.ts).

### DOM templates: `@chepchik/dom-template`

- `mountTemplate(container, html, options)` inserts trusted HTML and returns `refs` and `nodes`. The task manager uses `position: "replace"` and array references such as `ref="item[]"`.
- `component({ template, setup, onUpdate })` creates a component factory. `setup` receives `refs`, `props`, `state` and `signal` and may return cleanup. Calling the factory mounts an instance; `instance.update(props)` updates it and `instance.destroy()` cleans it up.
- `createState(initialValue)` creates state with `get()`, `set(value)` and `subscribe(callback, { signal })`. The users layout subscribes with the component signal to clean up automatically.

## Example application API

The following classes and helpers belong to this example and are not public package APIs.

### Components and tasks

- `Component(placeholderId, props?, template?)` mounts a template into an existing element. `props.events` maps event names to handlers; `props.data` supplies subclass data. Protected `componentElem` and `refs` refer to the container and collected elements. `triggerEvent(name, detail?, options?)` dispatches a custom event; options are `bubbles` and `cancelable`.
- `Task(id, title, isCompleted?, priority?)` stores `id`, `title`, `isCompleted` (default `false`) and `priority` (default `"medium"`; also `"high"` or `"low"`).
- `TaskManager(placeholderId, props)` expects `props.data.api` and accepts optional `dataTest`. Its refs are `form`, `taskPriority` and `tasksList`.
  - `getInform()` loads users as tasks; `searchTasks(term)` returns case-insensitive matches; `displayTasks()` redraws the list.
  - `addTask(title, priority)` adds a task; `getTasks()` returns the current array; `getTasksListElement()` returns the list element; `toggleCompleted(id)` changes completion; `deleteTask(id)` removes a task. Changes are saved to `localStorage`.
  - It dispatches `toast`, `onLoader` and `offLoader` events.
- `SearchPanel(placeholderId, props)` expects `props.data.taskManager`; its `searchInput` ref drives the task search.
- `Preloader(placeholderId, props?)` exposes `visiblePreloader()` and `notVisiblePreloader()`. `Toaster()` exposes `showToast(message, duration?)`, with a 3000 ms default.

### Services and session

- `new ApiService(url?)` sets the base URL (default `http://localhost:8081/`). `httpGet<T>(endpoint?, signal?)` issues a GET request and cancels the preceding request made by the same instance. `getUsers(signal?)` returns users with `id`, `name`, `username` and `email`. The shared `jsonPlaceholderApi` instance is configured in [container.ts](app/services/container.ts).
- `getAuthToken()`, `setAuthToken(token)`, `clearAuthToken()` and `isAuthenticated()` read, write, clear and check the demo token in `localStorage`.

### HTTP API

| Endpoint | Behavior |
| --- | --- |
| `GET /api/pages/:name` | Returns `{ title, content }` for `home` or `about`, or 404. |
| `POST /api/login` | Accepts `{ username, password }`; demo credentials return `{ token, user }`, otherwise 401. |
| `GET /api/me` | Returns `{ user }` with the demo Bearer token; otherwise 401. |

See [architecture](ARCHITECTURE.md) for the code layout. For complete package methods and properties, follow the package documentation links above.
