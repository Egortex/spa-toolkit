# @chepchik/dom-template — typed HTML templates and DOM components

English | [Русский](README.ru.md)

![coverage](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/Egortex/spa-toolkit/main/packages/dom-template/coverage-badge.json) ![size](https://img.shields.io/bundlephobia/minzip/@chepchik/dom-template)

A dependency-free TypeScript library for mounting HTML templates, collecting typed DOM references and building small components with lifecycle cleanup. It works with the real DOM without a virtual DOM or diffing.

## Why use it?

Use `mountTemplate` to avoid repeated DOM queries, `component` for UI with a lifecycle and cleanup, and `createState` when several pieces of code need to observe a value. Install it independently or use it with the other [spa-toolkit packages](../../README.md).

## Installation

```sh
npm install @chepchik/dom-template
```

## Quick start

```ts
import { mountTemplate } from "@chepchik/dom-template";

interface Refs {
  title: HTMLHeadingElement;
  button: HTMLButtonElement;
}

const container = document.querySelector<HTMLElement>("#app")!;
const { refs, nodes } = mountTemplate<Refs>(container,
  '<h1 ref="title">Hello</h1><button ref="button">Click</button>',
);
refs.button.addEventListener("click", () => {
  refs.title.textContent = "Clicked!";
});
// Later, remove the inserted root nodes:
nodes.forEach((node) => node.remove());
```

**Security:** the template is parsed as real HTML and is not sanitized. Pass trusted templates only; do not interpolate untrusted input without sanitizing it.

## API

### `keyedList(container, { key, create })`

Manages component instances by key. Call `list.update(items)` to create, update, reorder and remove items while retaining existing components; duplicate keys throw. `create(item)` must mount and return a `ComponentInstance` in `container`. Call `list.destroy()` to destroy owned components and remove the list's anchor. A destroyed list cannot be updated.

```ts
const list = keyedList(container, {
  key: (user: User) => user.id,
  create: (user) => UserRow(container, user),
});
list.update(users);
list.destroy();
```

### `mountTemplate<TRefs>(container, template, options?)`

Inserts an HTML string into an `HTMLElement` and returns `{ refs, nodes }`.

- `ref="name"` collects one element as `refs.name`. `ref="name[]"` collects multiple elements as an array. Duplicate single refs or mixing a single ref and a list of the same name throws.
- `options.position` is `"append"` (default), `"prepend"` or `"replace"`.
- `options.removeRefAttribute` defaults to `true`; set it to `false` to retain `ref` attributes.
- `refs` is the typed map of collected elements. `nodes` is an array of inserted root `ChildNode` objects.
- Exported types: `RefsMap`, `MountTemplateOptions` and `MountTemplateResult`.

### `component<TRefs, TProps>(definition)`

Creates a factory; calling `factory(container, props)` mounts an instance.

```ts
import { component } from "@chepchik/dom-template";

interface Refs {
  label: HTMLElement;
  button: HTMLButtonElement;
}

const Counter = component<Refs, { start: number }>({
  template: '<span ref="label"></span><button ref="button">+</button>',
  setup({ refs, props, state, signal }) {
    const count = state(props.start);
    refs.label.textContent = String(count.get());
    count.subscribe((value) => { refs.label.textContent = String(value); }, { signal });
    refs.button.addEventListener("click", () => count.set((n) => n + 1), { signal });
  },
});

const instance = Counter(document.querySelector<HTMLElement>("#app")!, { start: 0 });
// instance.update({ start: 2 }); // invokes onUpdate if supplied
// instance.destroy();
```

Definition properties:

- `template`: trusted HTML string.
- `setup(ctx)`: runs once on mount; optionally returns a cleanup function.
- `onUpdate(props, ctx)`: optional callback when `update` is called.

Setup context:

- `refs`: collected typed DOM references.
- `props`: current props object, updated by `instance.update`.
- `signal`: aborted when the instance is destroyed. Pass it to listeners, fetches and subscriptions that support it.
- `state(initial)`: alias for `createState`.
- `mountChild(factory, container, props)`: mounts a child and registers it for cascading destruction.

Instance properties and methods:

- `nodes`: inserted root nodes.
- `update(partialProps)`: merges props and calls `onUpdate` without remounting.
- `destroy()`: destroys children, aborts the signal, runs cleanup and removes nodes; repeated calls are safe.

Exported types: `ComponentDefinition`, `ComponentFactory`, `ComponentInstance`, `SetupContext` and `CleanupFn`.

### `createState<T>(initial): State<T>`

- `get()` returns the current value.
- `set(valueOrUpdater)` stores the value and synchronously notifies subscribers.
- `subscribe(callback, { signal }?)` subscribes to future changes and returns an unsubscribe function. It does not call the callback immediately; read `get()` for initial rendering. An abort signal automatically unsubscribes.
- Exported types: `State`, `StateSubscribeOptions` and `Unsubscribe`.

See the [Russian guide](README.ru.md) for more examples and the [OOP Task List](../../examples/oop-tasklist/README.md) for a complete application.
