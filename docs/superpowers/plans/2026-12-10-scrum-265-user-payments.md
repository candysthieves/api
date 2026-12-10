# План переноса истории платежей SCRUM-265

> Для выполнения плана используй навык executing-plans и отмечай завершённые шаги.

**Цель.** Закрыть старый PR, удалить прежнюю ветку локально и на GitHub, создать `SCRUM-265` от актуального `developer` и восстановить историю платежей в административном GraphQL API.

**Архитектура.** Поле `User.payments` реализуется в модуле `admin`. Резолвер передаёт ID родительского пользователя и параметры страницы через CQRS. Обработчик переиспользует существующий `GetSubscriptionHistoryQuery` из модуля payments в main и преобразует результат в GraphQL-модель.

**Технологии.** Git, GitHub, NestJS GraphQL и CQRS.

**Источник требований.** Коммит `ae4e69231b78f3a85ac3df09f1c063746d1b66d1` и [PR #82](https://github.com/candysthieves/api/pull/82). Задача SCRUM-265 в подключённом Linear недоступна. На момент проверки актуальная вершина `developer` на GitHub — `31d964c`, локальная ссылка — `fc6a9ba`. Дополнительный коммит на GitHub касается блокировки пользователей.

## 1. Заменить ветку

- [x] Проверить `git status --short --branch` и `git worktree list`. Сохранить незавершённые изменения пользователя. Учесть, что этот план может лежать в рабочем дереве отдельным незакоммиченным файлом.
- [x] Выполнить `git fetch origin --prune` и проверить точные имена и SHA обеих веток. Проверить состояние PR #82 и прочитать замечания ревью через `gh pr view 82 --repo candysthieves/api --comments`. Если старая ветка продвинулась, изучить добавленные коммиты до удаления.
- [x] Сохранить локальную ссылку на проверенную вершину старой ветки, например через `git tag backup/scrum-265 SCRUM-265/FEAT/graphql_add_payments_for_user`. Если локальная и удалённая вершины разошлись, сохранить обе.
- [x] Закрыть открытый PR через `gh pr close 82 --repo candysthieves/api`. GitHub сохранит историю и обсуждение. [Документация GitHub](https://docs.github.com/en/pull-requests/concepts/deploying-code#closing-pull-requests-that-wont-be-merged)
- [x] Удалить ветку на GitHub командой `git push origin --delete SCRUM-265/FEAT/graphql_add_payments_for_user`. Проверить через `git ls-remote --heads origin refs/heads/SCRUM-265/FEAT/graphql_add_payments_for_user`, что сервер больше не возвращает эту ссылку.
- [x] Удалить локальную ветку командой `git branch -D SCRUM-265/FEAT/graphql_add_payments_for_user` после проверки резервной ссылки. Снова обновить `origin/developer`, создать `git switch --no-track -c SCRUM-265 origin/developer` и проверить, что до реализации `HEAD` совпадает с `origin/developer`.

## 2. Реализовать поле в модуле admin

Пути ниже указаны относительно `apps/main/src/modules/admin/`.

- [x] В `api/resolvers/users.resolver.ts` добавить `UsersResolver.payments` для родительского `UserModel`. Восстановить контракт `payments(page: Int = 1, pageSize: Int = 6): [UserPayment]`. Для явно переданного `null` использовать те же значения по умолчанию, чтобы в запрос истории попадали числа. Сохранить правила пагинации действующего сервиса.
- [x] На поле применить существующее право `payments:read` через `@Permissions('payments:read')`, аналогично проверке `posts:read` для соседнего поля. Доступ к родительским запросам `user` и `users` проверяется существующими guards с правом `users:read`.
- [x] Добавить `application/query-handler/users/get-user-payments-for-graphql.query-handler.ts` и зарегистрировать его в `admin.module.ts`. Обработчик принимает `userId: number`, `page: number` и `pageSize: number` и выполняет `new GetSubscriptionHistoryQuery(String(userId), page, pageSize)`. Возвращает преобразованный `history.items`. Пустая история даёт `[]`. Ошибка сервиса проходит через действующий механизм ошибок GraphQL.
- [x] Добавить `api/mappers/user-payments.mapper.ts` и переиспользовать `UserPaymentModel`, уже подключённый к административному `UserModel`. Перенести из старого mapper поля `id`, `date`, `paymentDate`, `subscriptionEndDate`, `price`, `currency`, `subscriptionName`, `subscriptionType`, `paymentService` и соответствия `pending → PENDING`, `succeeded → SUCCEEDED`, `canceled → CANCELED`, `failed → FAILED`. Сохранить nullable-поля из результата payments.
- [x] Обновить `apps/main/schema.gql` и сверить поведение поля и аргументов по схеме, которую NestJS генерирует в e2e-тестах. Использовать текущие контракты и зависимости.

## 3. Проверить результат

- [x] Дополнить `apps/main/test/get-users-graphql.e2e-spec.ts` проверками через GraphQL с подменой зависимости истории платежей. Проверить запрос `user(id: ...)` с дефолтами, явной страницей и `null` в аргументах. Для `users` с несколькими пользователями убедиться, что каждый получает историю по собственному ID. Проверить пустую историю, преобразование четырёх статусов и nullable-полей.
- [x] Проверить доступ с обоими правами, отказ к полю с одним `users:read` и отсутствие вызова сервиса при отказе. Проверить, что ошибка зависимости даёт ошибку поля по правилам GraphQL и сохраняет доступные данные пользователя.
- [x] Запустить `pnpm run test:e2e --runTestsByPath apps/main/test/get-users-graphql.e2e-spec.ts` и `pnpm run build:main`. Проверить, что Jest выполнил тесты, а `git diff --check` завершился успешно.
- [x] Проверить итоговый diff относительно `origin/developer`, включая изменения рабочего дерева. Убедиться, что текущая ветка — `SCRUM-265`, старая ветка отсутствует локально и на сервере, а PR #82 закрыт. Публикация новой ветки и открытие нового PR выполняются по отдельному запросу.
