# spa-toolkit — инструменты TypeScript для веб-приложений

[English](README.md) | Русский

**spa-toolkit** — набор небольших независимых пакетов без runtime-зависимостей для создания веб-приложений на TypeScript и браузерном DOM. Клиентский роутер, типизированные формы с валидацией и HTML-шаблоны с компонентами можно использовать по отдельности или вместе, без привязки к UI-фреймворку.

### Зачем нужен spa-toolkit

Набор помогает строить приложения на стандартных API браузера, не реализуя каждый раз маршрутизацию, обработку форм и работу с DOM самостоятельно. Можно установить только нужные пакеты, находить ошибки на этапе проверки TypeScript и напрямую управлять DOM и очисткой ресурсов компонентов.

### Пакеты и документация

| Пакет | Возможности | Документация |
| --- | --- | --- |
| [@chepchik/spa-router](https://www.npmjs.com/package/@chepchik/spa-router) | SPA-роутер: History API, типобезопасные маршруты, ленивая загрузка страниц, вложенные layout, loader, guard, кэш запросов, prefetch и View Transitions. | [README и API роутера](packages/spa-router/README.ru.md) |
| [@chepchik/bind-form](https://www.npmjs.com/package/@chepchik/bind-form) | HTML-формы: типизированные значения, валидация по схеме, асинхронные и серверные ошибки, состояние и доступность. | [README и API форм](packages/bind-form/README.ru.md) |
| [@chepchik/dom-template](https://www.npmjs.com/package/@chepchik/dom-template) | HTML-шаблоны, типизированные ссылки на DOM-элементы, компоненты с состоянием и очисткой ресурсов. | [README и API шаблонов](packages/dom-template/README.ru.md) |

Подробные описания методов и примеры находятся в README пакетов. Полное приложение на всех трёх пакетах — [OOP Task List](examples/oop-tasklist/README.ru.md).

### Установка

Установите только нужные пакеты:

```sh
npm install @chepchik/spa-router @chepchik/bind-form @chepchik/dom-template
```

### Быстрый старт: маршрутизация SPA

Добавьте в HTML `<main id="app"></main>`. Модули страниц загружаются по запросу:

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
    container.textContent = "Задача " + ctx.params.id;
  },
};
export default page;
```

Также создайте модуль страницы `pages/home.ts`. Для History API настройте сервер так, чтобы маршруты приложения возвращали входной HTML-файл SPA. Подробнее о загрузчиках, guard, layout, кэше и навигации — в [документации роутера](packages/spa-router/README.ru.md).

### Быстрый старт: типизированная форма

```html
<form id="signup">
  <label>Имя <input name="name" /></label>
  <span data-error-for="name"></span>
  <label>Возраст <input name="age" type="number" /></label>
  <span data-error-for="age"></span>
  <button type="submit">Отправить</button>
</form>
```

```ts
import { createForm } from "@chepchik/bind-form";

const form = document.querySelector<HTMLFormElement>("#signup")!;
const handle = createForm(form, {
  schema: {
    name: { required: "Введите имя" },
    age: { type: "number", min: { value: 18, message: "Минимальный возраст — 18" } },
  },
  onSubmit(values) {
    console.log(values.name, values.age); // string, number
  },
});

// При удалении формы вызовите handle(), чтобы снять обработчики.
```

Асинхронная валидация, серверные ошибки, состояние, доступность и API `bindForm` описаны в [документации форм](packages/bind-form/README.ru.md).

### Быстрый старт: HTML-шаблоны и ссылки на DOM

```ts
import { mountTemplate } from "@chepchik/dom-template";

interface Refs {
  title: HTMLHeadingElement;
  button: HTMLButtonElement;
}

const container = document.querySelector<HTMLElement>("#app")!;
const { refs } = mountTemplate<Refs>(container,
  '<h1 ref="title">Привет</h1><button ref="button">Нажать</button>',
);
refs.button.addEventListener("click", () => {
  refs.title.textContent = "Нажато!";
});
```

Передавайте в `mountTemplate` только доверенный HTML: функция не очищает шаблоны от опасной разметки. О `component()`, `createState()`, жизненном цикле и очистке ресурсов читайте в [документации шаблонов](packages/dom-template/README.ru.md).

### Пример приложения

[OOP Task List](examples/oop-tasklist/README.ru.md) объединяет три пакета и Express API. Это workspace-пакет, использующий текущий локальный код пакетов. Запуск из корня репозитория:

```sh
pnpm install
pnpm --filter oop-tasklist-example run dev
```

Откройте `http://localhost:5173`. Для примера нужен Node.js 22+; сборка и запуск в production описаны в его README.

### Бенчмарки

[Набор бенчмарков](benchmarks/README.md) сравнивает примеры приложений на spa-toolkit, React, Solid, Svelte и Vue. В документации приведены результаты одного прогона, методика и ограничения сравнения.
