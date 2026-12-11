/**
 * Разово заполняет имена в старых платежах ClickHouse из PostgreSQL по userId.
 * Платежи и подписки пользователей, которых уже нет, удаляются.
 * migrate.ts вызывает этот код перед require_payment_user_name.sql,
 * чтобы сделать user_name обязательным после переноса данных.
 */
import { Kysely, sql } from 'kysely';
import { Pool } from 'pg';
import { loadEnvironment as loadMainEnvironment } from '../../../main/src/env/load-env.js';
import type { PaymentDatabase } from './types/payment-database.type.js';

const BATCH_SIZE = 500;
type UsernameRow = { userId: string; username: string };
export type MigrationDatabase = Pick<PaymentDatabase, 'payments'> & {
  _migrations: { name: string };
};

export async function backfillPaymentUsernamesFromMain(
  db: Kysely<MigrationDatabase>,
): Promise<void> {
  let postgres: Pool | undefined;
  try {
    await backfillPaymentUsernames(db, async (userIds) => {
      if (!postgres) {
        loadMainEnvironment();
        const connectionString = process.env.DATABASE_URL;
        if (!connectionString) {
          throw new Error(
            'Main DATABASE_URL is required to backfill payment usernames',
          );
        }
        postgres = new Pool({ connectionString });
      }
      const { rows } = await postgres.query<UsernameRow>(
        'SELECT id::text AS "userId", user_name AS username FROM "User" WHERE id::text = ANY($1::text[])',
        [userIds],
      );
      return rows;
    });
  } finally {
    await postgres?.end();
  }
}

async function backfillPaymentUsernames(
  db: Kysely<MigrationDatabase>,
  findUsers: (userIds: string[]) => Promise<UsernameRow[]>,
): Promise<void> {
  let batch = await readUserIds(db);
  while (batch.length) {
    const userIds = batch.map(({ userId }) => userId);
    const users = await findUsers(userIds);
    const hasUsers = users.length > 0;
    if (hasUsers) {
      const ids = sql.join(users.map(({ userId }) => clickHouseString(userId)));
      const names = sql.join(
        users.map(({ username }) => clickHouseString(username)),
      );
      await sql`
          ALTER TABLE payments UPDATE user_name = transform(
            user_id, [${ids}], [${names}], ''
          )
          WHERE user_id IN (${ids})
            AND (isNull(user_name) OR user_name = '')
          SETTINGS mutations_sync = 1
        `.execute(db);
    }

    const foundIds = new Set(users.map(({ userId }) => userId));
    const orphanIds = userIds.filter((userId) => !foundIds.has(userId));
    const hasOrphans = orphanIds.length > 0;
    if (hasOrphans) {
      const ids = sql.join(orphanIds.map(clickHouseString));
      await sql`
          ALTER TABLE subscriptions DELETE
          WHERE user_id IN (${ids})
          SETTINGS mutations_sync = 1
        `.execute(db);
      await sql`
          ALTER TABLE payments DELETE
          WHERE user_id IN (${ids})
          SETTINGS mutations_sync = 1
        `.execute(db);
    }

    batch = await readUserIds(db, userIds.at(-1));
  }
}

async function readUserIds(db: Kysely<MigrationDatabase>, after?: string) {
  let query = db
    .selectFrom('payments')
    .select(sql<string>`user_id`.as('userId'))
    .distinct()
    .orderBy(sql`user_id`)
    .limit(BATCH_SIZE);
  if (after !== undefined) {
    query = query.where(sql<string>`user_id`, '>', clickHouseString(after));
  }
  return query.execute();
}

function clickHouseString(value: string) {
  // The dialect interpolates strings and does not escape every backslash.
  return sql<string>`unhex(${Buffer.from(value).toString('hex')})`;
}
