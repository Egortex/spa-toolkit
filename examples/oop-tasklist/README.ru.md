# OOP Task List — пример SPA на чистом TypeScript

[English](README.md) | Русский

OOP Task List показывает совместную работу пакетов [spa-toolkit](../../README.ru.md) в одностраничном приложении: маршрутизацию, типизированные формы и DOM-компоненты. В примере есть список задач, поиск, страницы пользователей, демонстрационная форма, авторизация и Express API.

## Зачем нужен пример

Он показывает, как связать маршруты, загрузку данных, формы и очистку компонентов в одном приложении. Зависимости `@chepchik/*` используют `workspace:*`, поэтому пример работает с локальными пакетами репозитория. Авторизация демонстрационная и не предназначена для production.

## Запуск приложения

Нужны Node.js 22+ и версия pnpm из корневого `package.json`. Из корня репозитория:

```sh
pnpm install
pnpm --filter oop-tasklist-example run dev
```

Откройте http://localhost:5173. Vite проксирует `/api` на Express-сервер с портом 3001.

```sh
pnpm --filter oop-tasklist-example run build
pnpm --filter oop-tasklist-example run start
pnpm --filter oop-tasklist-example run typecheck
```

После сборки приложение доступно на http://localhost:3001. Для Docker выполните `docker compose up --build` в папке примера. Демо-логин: `admin` / `admin`; токен сохраняется в `localStorage`.

## Страницы

| Маршрут | Назначение |
| --- | --- |
| `/`, `/about` | Загрузка содержимого из локального API; About также читает query-параметр `ref`. |
| `/tasks` | Добавление, поиск, выполнение и удаление задач в `localStorage`. |
| `/form-demo` | Типизированные поля, валидация при вводе, асинхронная проверка имени и имитация ошибок сервера. |
| `/users`, `/users/:id` | Общий layout пользователей и детали пользователя из JSONPlaceholder. |
| `/login`, `/profile` | Демо-авторизация и профиль, защищённый guard. |
| `*` | Страница 404. |

## API пакетов в примере

Здесь перечислены методы и свойства, **используемые примером**. Полное описание API, параметров и типов находится в README [роутера](../../packages/spa-router/README.ru.md), [форм](../../packages/bind-form/README.ru.md) и [DOM-шаблонов](../../packages/dom-template/README.ru.md).

### Роутер: `@chepchik/spa-router`

- `defineRoutes(map)` задаёт типизированную карту имён и путей. Пример объявляет `namedRoutes` вместе с массивом `routes` в [routes.ts](app/pages/routes.ts).
- `new Router(routes, container, namedRoutes)` создаёт роутер. `start()` запускает навигацию; `navigate(name, params)` переходит по имени маршрута; `route(name).href(params)` формирует URL. `onStatusChange(callback)` и `onPhaseChange(callback)` отслеживают навигацию.
- В маршрутах используются `path`, ленивая загрузка `load`, `layout` (один загрузчик или цепочка) и `preload`. Модуль страницы может содержать `loader(ctx)`, `guard(ctx)`, `skeleton(container)`, `render(container, data, ctx)` и `errorBoundary(container, error, ctx)`. Render может вернуть функцию очистки.
- `ctx.path`, `ctx.params`, `ctx.query` и `ctx.signal` содержат путь, параметры маршрута, query-параметры и сигнал отмены навигации. `render(container, ctx)` layout возвращает `outlet` и при необходимости `update(ctx)` и `cleanup()`.
- `loader({ key, staleTime, load })` задаёт кэшируемую загрузку страницы. `query({ key, staleTime, loader })` получает данные вне загрузчика страницы; результат содержит `data` и необязательный `revalidation` для фонового обновления. См. [страницу пользователя](app/pages/users/%5Bid%5D/index.page.ts) и [layout пользователей](app/layouts/users/index.layout.ts).

### Формы: `@chepchik/bind-form`

- `createForm(form, options)` привязывается к HTML-форме и возвращает вызываемый обработчик очистки.
- В примере используются `schema`, `errorElement`, `validateOn`, `errorMessages`, `onStateChange`, `onSubmit` и `resetOnSuccess`. Правила полей: `type`, `required`, `pattern`, `minLength`, `maxLength`, `min`, `max`, `validate` и `async`; ограничения задаются через `{ value, message }`.
- `handle.getValues()` читает значения, `setValue(field, value)` меняет поле, `watch(field, callback)` подписывается на изменения, `reset()` сбрасывает форму, `handle()` снимает обработчики.
- Демо выводит `isDirty`, `isSubmitting`, `touched`, `dirty`, `errors` и `formError` из callback состояния. `FormSubmitError` преобразует имитированный ответ сервера с помощью `errorMessages`. См. [пример формы](app/pages/form-demo/index.page.ts).

### DOM-шаблоны: `@chepchik/dom-template`

- `mountTemplate(container, html, options)` вставляет доверенный HTML и возвращает `refs` и `nodes`. Менеджер задач использует `position: "replace"` и массивы ссылок вида `ref="item[]"`.
- `component({ template, setup, onUpdate })` создаёт фабрику компонентов. `setup` получает `refs`, `props`, `state` и `signal` и может вернуть функцию очистки. Вызов фабрики монтирует экземпляр; `instance.update(props)` обновляет его, `instance.destroy()` освобождает ресурсы.
- `createState(initialValue)` создаёт состояние с методами `get()`, `set(value)` и `subscribe(callback, { signal })`. Layout пользователей подписывается с сигналом компонента для автоматической отписки.

## API приложения-примера

Следующие классы и функции принадлежат примеру и не являются публичным API пакетов.

### Компоненты и задачи

- `Component(placeholderId, props?, template?)` вставляет шаблон в существующий элемент. `props.events` связывает имена событий с обработчиками, `props.data` передаёт данные наследнику. Защищённые `componentElem` и `refs` содержат контейнер и ссылки на элементы. `triggerEvent(name, detail?, options?)` отправляет событие с параметрами `bubbles` и `cancelable`.
- `Task(id, title, isCompleted?, priority?)` хранит `id`, `title`, `isCompleted` (по умолчанию `false`) и `priority` (по умолчанию `"medium"`; также `"high"` или `"low"`).
- `TaskManager(placeholderId, props)` ожидает `props.data.api` и принимает необязательный `dataTest`. Ссылки: `form`, `taskPriority` и `tasksList`.
  - `getInform()` загружает пользователей как задачи; `searchTasks(term)` ищет без учёта регистра; `displayTasks()` перерисовывает список.
  - `addTask(title, priority)` добавляет задачу; `getTasks()` возвращает текущий массив; `getTasksListElement()` возвращает элемент списка; `toggleCompleted(id)` меняет статус; `deleteTask(id)` удаляет задачу. Изменения сохраняются в `localStorage`.
  - Компонент отправляет события `toast`, `onLoader` и `offLoader`.
- `SearchPanel(placeholderId, props)` ожидает `props.data.taskManager`; ссылка `searchInput` используется для поиска задач.
- `Preloader(placeholderId, props?)` предоставляет `visiblePreloader()` и `notVisiblePreloader()`. `Toaster()` предоставляет `showToast(message, duration?)`, по умолчанию 3000 мс.

### Сервисы и сессия

- `new ApiService(url?)` задаёт базовый URL (по умолчанию `http://localhost:8081/`). `httpGet<T>(endpoint?, signal?)` выполняет GET и отменяет предыдущий запрос того же экземпляра. `getUsers(signal?)` возвращает пользователей со свойствами `id`, `name`, `username` и `email`. Общий экземпляр `jsonPlaceholderApi` настроен в [container.ts](app/services/container.ts).
- `getAuthToken()`, `setAuthToken(token)`, `clearAuthToken()` и `isAuthenticated()` читают, записывают, удаляют и проверяют демо-токен в `localStorage`.

### HTTP API

| Endpoint | Поведение |
| --- | --- |
| `GET /api/pages/:name` | Возвращает `{ title, content }` для `home` или `about` либо 404. |
| `POST /api/login` | Принимает `{ username, password }`; при верных демо-данных возвращает `{ token, user }`, иначе 401. |
| `GET /api/me` | Возвращает `{ user }` при предъявлении демо Bearer-токена, иначе 401. |

Расположение кода описано в [архитектуре](ARCHITECTURE.md). Полное описание методов и свойств пакетов доступно по ссылкам выше.
