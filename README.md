# spa-toolkit — TypeScript tools for building web applications

English | [Русский](README.ru.md)

**spa-toolkit** is a collection of small, independent, dependency-free TypeScript packages for building web applications with the browser DOM. Add client-side routing, typed form validation, or HTML templates and components to a vanilla JavaScript or TypeScript project. Use each package independently or combine them without a UI framework.

### Why spa-toolkit?

Build on standard browser APIs while keeping routing, form handling and DOM composition in focused packages. Install only what your application needs, use TypeScript types to catch mistakes early, and keep direct control of the DOM and component cleanup.

### Packages and documentation

| Package | Features | Documentation |
| --- | --- | --- |
| [@chepchik/spa-router](https://www.npmjs.com/package/@chepchik/spa-router) | Client-side SPA router with History API, typed routes, lazy-loaded pages, nested layouts, loaders, guards, query caching, prefetch and View Transitions. | [Router README and API](packages/spa-router/README.md) |
| [@chepchik/bind-form](https://www.npmjs.com/package/@chepchik/bind-form) | Typed HTML forms with schema validation, async and server errors, form state and accessibility. | [Form README and API](packages/bind-form/README.md) |
| [@chepchik/dom-template](https://www.npmjs.com/package/@chepchik/dom-template) | HTML templates, typed DOM references, components with state and lifecycle cleanup. | [DOM template README and API](packages/dom-template/README.md) |

The package documentation provides detailed API descriptions and examples in Russian. See the [OOP Task List example](examples/oop-tasklist/README.md) for a complete application using all three packages.

### Installation

Install only the packages you need:

```sh
npm install @chepchik/spa-router @chepchik/bind-form @chepchik/dom-template
```

### Quick start: client-side routing

Add `<main id="app"></main>` to your HTML. Page modules are loaded on demand:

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

Provide a `pages/home.ts` page module as well. Configure your server to serve the SPA entry point for application routes when using History API. See [router documentation](packages/spa-router/README.md) for loaders, guards, layouts, cache and navigation.

### Quick start: typed form validation

```html
<form id="signup">
  <label>Name <input name="name" /></label>
  <span data-error-for="name"></span>
  <label>Age <input name="age" type="number" /></label>
  <span data-error-for="age"></span>
  <button type="submit">Submit</button>
</form>
```

```ts
import { createForm } from "@chepchik/bind-form";

const form = document.querySelector<HTMLFormElement>("#signup")!;
const handle = createForm(form, {
  schema: {
    name: { required: "Enter your name" },
    age: { type: "number", min: { value: 18, message: "Minimum age is 18" } },
  },
  onSubmit(values) {
    console.log(values.name, values.age); // string, number
  },
});

// Call handle() when the form is unmounted to remove its listeners.
```

See [form documentation](packages/bind-form/README.md) for async validation, server errors, state, accessibility and the existing `bindForm` API.

### Quick start: HTML templates and DOM references

```ts
import { mountTemplate } from "@chepchik/dom-template";

interface Refs {
  title: HTMLHeadingElement;
  button: HTMLButtonElement;
}

const container = document.querySelector<HTMLElement>("#app")!;
const { refs } = mountTemplate<Refs>(container,
  '<h1 ref="title">Hello</h1><button ref="button">Click</button>',
);
refs.button.addEventListener("click", () => {
  refs.title.textContent = "Clicked!";
});
```

Pass only trusted HTML to `mountTemplate`; it does not sanitize templates. See [DOM template documentation](packages/dom-template/README.md) for `component()`, `createState()`, lifecycle and cleanup.

### Example application

[OOP Task List](examples/oop-tasklist/README.md) combines all three packages with an Express API. This workspace package uses the current local package sources. From the repository root:

```sh
pnpm install
pnpm --filter oop-tasklist-example run dev
```

Open `http://localhost:5173`. The example requires Node.js 22+; its README covers build and production.

### Benchmarks

The [benchmark suite](benchmarks/README.md) compares example applications using spa-toolkit, React, Solid, Svelte and Vue. The documentation includes a recorded run, methodology and limitations.
