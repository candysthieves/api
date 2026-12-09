import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const database = `shared_ids_test_${randomUUID().replaceAll('-', '')}`;
const container = process.env.TEST_POSTGRES_CONTAINER ?? 'postgres-db';
const migration = readFileSync(
  new URL(
    '../prisma/migrations/20261209190000_shared_account_ids/migration.sql',
    import.meta.url,
  ),
  'utf8',
);
let created = false;

before(() => {
  execFileSync('docker', [
    'exec',
    container,
    'createdb',
    '-U',
    'postgres',
    database,
  ]);
  created = true;
});

after(() => {
  if (created) {
    execFileSync('docker', [
      'exec',
      container,
      'dropdb',
      '-U',
      'postgres',
      '--force',
      database,
    ]);
  }
});

function sql(schema, statement) {
  return execFileSync(
    'docker',
    [
      'exec',
      '-i',
      container,
      'psql',
      '-X',
      '-qAt',
      '-v',
      'ON_ERROR_STOP=1',
      '-U',
      'postgres',
      '-d',
      database,
    ],
    {
      input: `SET search_path TO "${schema}";\n${statement}`,
      encoding: 'utf8',
    },
  ).trim();
}

function fixture(schema) {
  sql(
    schema,
    `
    CREATE SCHEMA "${schema}";
    CREATE TABLE "User" (id SERIAL PRIMARY KEY, label TEXT NOT NULL UNIQUE);
    CREATE TABLE "AdminUser" (id SERIAL PRIMARY KEY, label TEXT NOT NULL UNIQUE);
    CREATE TABLE "AdminSession" (
      id TEXT PRIMARY KEY,
      admin_user_id INTEGER NOT NULL REFERENCES "AdminUser"(id) ON UPDATE CASCADE ON DELETE CASCADE
    );
    CREATE TABLE "AdminUserPermission" (
      admin_user_id INTEGER NOT NULL REFERENCES "AdminUser"(id) ON UPDATE CASCADE ON DELETE CASCADE,
      permission_id INTEGER NOT NULL,
      PRIMARY KEY (admin_user_id, permission_id)
    );
  `,
  );
}

test('remaps only colliding admins and preserves users, permissions and sessions', () => {
  const schema = 'collisions';
  fixture(schema);
  sql(
    schema,
    `
    INSERT INTO "User" (label) VALUES ('user-one'), ('user-two');
    INSERT INTO "AdminUser" (label) VALUES ('admin-collision');
    INSERT INTO "AdminUser" (id, label) VALUES (3, 'admin-unique');
    INSERT INTO "AdminSession" VALUES ('session-one', 1), ('session-three', 3);
    INSERT INTO "AdminUserPermission" VALUES (1, 10), (3, 20);
  `,
  );
  assert.equal(
    sql(schema, 'SELECT count(*) FROM "User" JOIN "AdminUser" USING (id)'),
    '1',
  );
  sql(schema, migration);
  assert.equal(
    sql(schema, 'SELECT count(*) FROM "User" JOIN "AdminUser" USING (id)'),
    '0',
  );
  assert.equal(
    sql(schema, 'SELECT id, label FROM "User" ORDER BY id'),
    '1|user-one\n2|user-two',
  );
  assert.equal(
    sql(schema, 'SELECT id FROM "AdminUser" WHERE label = \'admin-unique\''),
    '3',
  );
  assert.equal(
    sql(schema, 'SELECT id FROM "AdminUser" WHERE label = \'admin-collision\''),
    '4',
  );
  assert.equal(
    sql(schema, 'SELECT id, admin_user_id FROM "AdminSession" ORDER BY id'),
    'session-one|4\nsession-three|3',
  );
  assert.equal(
    sql(
      schema,
      'SELECT admin_user_id, permission_id FROM "AdminUserPermission" ORDER BY permission_id',
    ),
    '4|10\n3|20',
  );
  assert.equal(
    sql(
      schema,
      'INSERT INTO "User" (label) VALUES (\'new-user\') RETURNING id',
    ),
    '5',
  );
  assert.equal(
    sql(
      schema,
      'INSERT INTO "AdminUser" (label) VALUES (\'new-admin\') RETURNING id',
    ),
    '6',
  );
});

test('starts empty tables at one and shares the counter', () => {
  const schema = 'empty_tables';
  fixture(schema);
  sql(schema, migration);
  assert.equal(
    sql(
      schema,
      'INSERT INTO "AdminUser" (label) VALUES (\'admin\') RETURNING id',
    ),
    '1',
  );
  assert.equal(
    sql(schema, 'INSERT INTO "User" (label) VALUES (\'user\') RETURNING id'),
    '2',
  );
});

test('does not reuse IDs consumed by old sequences even when rows were deleted', () => {
  const schema = 'high_water';
  fixture(schema);
  sql(
    schema,
    `
    SELECT setval('"User_id_seq"', 100);
    SELECT setval('"AdminUser_id_seq"', 150);
    INSERT INTO "AdminUser" (label) VALUES ('deleted-admin');
    DELETE FROM "AdminUser";
  `,
  );
  sql(schema, migration);
  assert.equal(
    sql(schema, 'INSERT INTO "User" (label) VALUES (\'user\') RETURNING id'),
    '152',
  );
  assert.equal(
    sql(
      schema,
      'INSERT INTO "AdminUser" (label) VALUES (\'admin\') RETURNING id',
    ),
    '153',
  );
});

test('concurrent connections allocate distinct IDs across both tables', async () => {
  const schema = 'concurrent_inserts';
  fixture(schema);
  sql(schema, migration);
  const results = await Promise.all(
    Array.from({ length: 24 }, async (_, index) => {
      const table = index % 2 === 0 ? 'User' : 'AdminUser';
      const { stdout } = await execFileAsync('docker', [
        'exec',
        container,
        'psql',
        '-X',
        '-qAt',
        '-v',
        'ON_ERROR_STOP=1',
        '-U',
        'postgres',
        '-d',
        database,
        '-c',
        `SET search_path TO "${schema}"; INSERT INTO "${table}" (label) VALUES ('account-${index}') RETURNING id`,
      ]);
      return Number(stdout.trim());
    }),
  );
  assert.ok(results.every(Number.isSafeInteger));
  assert.equal(new Set(results).size, 24);
  assert.equal(
    sql(schema, 'SELECT count(*) FROM "User" JOIN "AdminUser" USING (id)'),
    '0',
  );
});
