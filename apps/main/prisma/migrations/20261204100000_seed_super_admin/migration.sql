INSERT INTO "SuperAdmin" ("email", "password", "updated_at")
VALUES (
  'admin@gmail.com',
  '$argon2id$v=19$m=19456,t=2,p=1$GgiiG7zdpi9tk7aGyKVbNw$+5dP+n0bVI8mvk9pHwQgjNga09ACYe2rgC9lRc7WvFM',
  CURRENT_TIMESTAMP
)
ON CONFLICT ("email") DO NOTHING;
