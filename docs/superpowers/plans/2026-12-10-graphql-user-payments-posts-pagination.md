# План сортировки и пагинации платежей и постов пользователя в GraphQL

> После согласования контракта выполняй шаги с навыком executing-plans.

**Цель.** Дать администратору возможность отдельно выбрать порядок сортировки и страницу для `User.payments` и `User.posts` в запросах `user` и `users`.

**Архитектура.** Резолвер берёт ID из родительского `User`. PostgreSQL выбирает страницу постов каждого пользователя, а ClickHouse выбирает страницу его платежей. Сортировка применяется до пагинации. Сохраняются проверки прав `posts:read` и `payments:read`.

**Исходный код.** Ветка `SCRUM-265/FEAT/add_payments_to_user`, коммит `ff90520`. Платежи уже принимают `page` и `pageSize` и отсортированы по дате создания по убыванию. Посты загружаются через общий DataLoader и возвращаются целиком.

## 1. Согласовать GraphQL-контракт

- [x] Использовать тот же формат, что у `Query.users`: аргументы `page`, `pageSize`, `sortBy`, `sortDirection` и ответы списками. Взять `page=1`, `pageSize=8`, `sortDirection=DESC`, а для значений страницы меньше 1 применять нормализацию к 1, как в `users`. Пропущенные аргументы и явный `null` используют значения по умолчанию. При запросе без аргументов посты теперь ограничены восемью записями, а размер страницы платежей меняется с 6 на 8.
- [x] Для постов переиспользовать действующий `PostSortBy`: `DESCRIPTION`, `USER_ID`, `CREATED_AT`. По умолчанию сортировать по `CREATED_AT`.
- [x] Для платежей добавить четыре поля: `SUBSCRIPTION_TYPE` → `subscriptionType`, `PRICE` → `price`, `PAYMENT_SERVICE` → провайдер `STRIPE` или `YOOKASSA`, `PAYMENT_DATE` → дата фактической оплаты. Если `sortBy` пропущен, сортировать по дате создания попытки платежа. Платежи без даты оплаты идут последними в обоих направлениях.

## 2. Добавить сортировку платежей

- [x] В `apps/main/src/modules/admin/api/resolvers/users.resolver.ts` принять аргументы сортировки и переиспользовать `SortDirection`. Преобразовать GraphQL-значения в ограниченные значения общего контракта и передать их через `GetUserPaymentsForGraphQLQuery`.
- [x] В `libs/contracts/subscription-history.contract.ts` добавить необязательные `sortBy` (`subscriptionType | price | paymentService | paymentDate`) и `sortDirection` (`asc | desc`) в `GetSubscriptionHistoryContract`. Передать параметры через обработчик истории в main, TCP-контроллер `subscriptions.controller.ts` и обработчик истории в payments. Для запроса без сортировки сохранить последовательность `createdAt DESC, id DESC`, которую использует REST-история.
- [x] В `apps/payments/src/modules/payments/infrastructure/repositories/payments/payments.query.repository.ts` использовать фиксированное соответствие полей: тип подписки → `subscription_types.namePaymentStatus`, цена → `payments.amount`, дата оплаты → `payments.paymentDate`, провайдер → `payments.provider`. Сортировать по выбранному выражению и затем по `id`, применять `LIMIT/OFFSET` после сортировки. Сохранить фильтр по `userId` и подсчёт `totalCount` для REST.

## 3. Добавить сортировку и пагинацию постов

- [x] В `UsersResolver.posts` принять аргументы с существующим `PostSortBy`, сохранить проверку `posts:read` и передать в `UserLoadersService` ID родительского пользователя вместе с нормализованными аргументами. При `USER_ID` все посты одного пользователя равны по основному ключу, поэтому их порядок определяется вторичным ключом `id`.
- [x] В `apps/main/src/modules/admin/application/loaders/user-loaders.service.ts` учитывать в ключе кеша `userId`, страницу, размер страницы и сортировку. Группировать запросы с одинаковыми параметрами, чтобы сохранить пакетную загрузку при запросе `users`. Вернуть каждому ключу соответствующую страницу, а для пользователя без постов — пустой список.
- [x] В `apps/main/src/modules/user-accounts/infrastructure/repositories/post-repositories/posts.query.repository.ts` добавить пакетную выборку страниц. Пронумеровать строки через `ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY <колонка>, id)` и выбрать для каждого пользователя номера больше `(page - 1) * pageSize` и не больше `page * pageSize`. Параметризовать значения. Колонку и направление брать из фиксированных вариантов SQL. Сохранить фильтр `will_be_deleted IS NULL` и маппинг `PostsMapper.toGraphQLPostModel`.

## 4. Проверить контракт и данные

- [x] Обновить `apps/main/schema.gql` через генерацию схемы. Расширить `apps/main/test/get-users-graphql.e2e-spec.ts`: проверить дефолты, вторую страницу, оба направления сортировки, пустую страницу, недопустимые аргументы и отсутствие прав. Проверить `users` с двумя пользователями и запрос одного поля с разными аргументами через GraphQL-алиасы, чтобы выявить ошибки группировки и кеша.
- [x] Проверить запросы репозиториев на изолированных локальных PostgreSQL и ClickHouse. Проверить каждое согласованное поле сортировки, неоплаченные платежи с `null` в датах, два ID пользователя и записи с одинаковыми значениями сортировки. Убедиться, что страницы независимы, порядок стабилен, посты с датой удаления исключены, а история платежей без новых параметров сохраняет прежний порядок.
- [x] Запустить `pnpm run test:e2e --runTestsByPath apps/main/test/get-users-graphql.e2e-spec.ts`, целевые unit-тесты запросов, `pnpm run build:main`, `pnpm run build:payments` и `git diff --check`.
