# Архитектура OOP Task List

[English](README.md) | [Русский](README.ru.md)

Пример состоит из браузерного SPA и Express-сервера. Он использует локальные workspace-пакеты `@chepchik/spa-router`, `@chepchik/bind-form` и `@chepchik/dom-template`. Описание API и запуск находятся в [README примера](README.ru.md).

## Клиент

- [main.ts](main.ts) создаёт роутер, прелоадер и уведомления, подписывается на статусы и фазы навигации и запускает роутер.
- [app/pages/routes.ts](app/pages/routes.ts) содержит явный реестр маршрутов и типизированные имена. Страницы загружаются динамическими импортами. Роутер находится в пакете `spa-router`, а не внутри приложения.
- `app/pages/` содержит модули страниц и их HTML/SCSS. Страницы могут определять загрузку данных, guard, skeleton, обработчик ошибки и рендер с очисткой.
- `app/layouts/main/` содержит общую навигацию. `app/layouts/users/` добавляет список пользователей и outlet для деталей; данные списка получаются через `query()`, а обновление DOM использует `createState()`.
- `app/components/` содержит базовый класс `Component`, задачи, поиск, прелоадер и уведомления. Страницы и layout используют `component()` из `dom-template`; существующий OOP-слой использует `mountTemplate()`.
- `app/services/` содержит `ApiService` и общий экземпляр для JSONPlaceholder. `app/session/` хранит демонстрационный токен. Формы используют `createForm()` из `bind-form`.

## Сервер и данные

[server/index.ts](server/index.ts) предоставляет `GET /api/pages/:name`, `POST /api/login` и защищённый `GET /api/me`. Middleware в `server/middleware/` логирует запросы и проверяет демо-токен. При наличии сборки сервер раздаёт `dist/` и возвращает `index.html` для остальных не-API GET-запросов.

Задачи и демо-токен сохраняются в `localStorage` браузера; список пользователей загружается из JSONPlaceholder. Логин и токен предназначены только для демонстрации.

## Сборка

Vite собирает клиент и проксирует `/api` на локальный Express-сервер. Клиент и сервер имеют отдельные TypeScript-конфигурации. `Dockerfile` и `docker-compose.yml` позволяют собрать и запустить пример в контейнере. Команды приведены в [README примера](README.ru.md).
