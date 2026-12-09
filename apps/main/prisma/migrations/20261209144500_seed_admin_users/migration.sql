-- Add AdminUserStatus enum and status column
CREATE TYPE "AdminUserStatus" AS ENUM ('ADMIN', 'MODERATOR');
ALTER TABLE "AdminUser" ADD COLUMN "status" "AdminUserStatus" NOT NULL DEFAULT 'MODERATOR';

-- Seed AdminUsers
INSERT INTO "AdminUser" ("email", "password", "status", "updated_at")
VALUES
  ('lschinner@abs.lat', '$argon2id$v=19$m=19456,t=2,p=1$O+Mwy/Ygb9A1Si2KFN5s9w$o+8zGjBI/MxLakrrfuOSuXtYnGfsfZ+pIlboculL9bA', 'ADMIN', CURRENT_TIMESTAMP),
  ('william69@britain.lat', '$argon2id$v=19$m=19456,t=2,p=1$O+Mwy/Ygb9A1Si2KFN5s9w$o+8zGjBI/MxLakrrfuOSuXtYnGfsfZ+pIlboculL9bA', 'MODERATOR', CURRENT_TIMESTAMP),
  ('alice.johnson@britain.lat', '$argon2id$v=19$m=19456,t=2,p=1$O+Mwy/Ygb9A1Si2KFN5s9w$o+8zGjBI/MxLakrrfuOSuXtYnGfsfZ+pIlboculL9bA', 'ADMIN', CURRENT_TIMESTAMP),
  ('wbradtke@abs.lat', '$argon2id$v=19$m=19456,t=2,p=1$O+Mwy/Ygb9A1Si2KFN5s9w$o+8zGjBI/MxLakrrfuOSuXtYnGfsfZ+pIlboculL9bA', 'MODERATOR', CURRENT_TIMESTAMP),
  ('ward.lueilwitz@abs.lat', '$argon2id$v=19$m=19456,t=2,p=1$O+Mwy/Ygb9A1Si2KFN5s9w$o+8zGjBI/MxLakrrfuOSuXtYnGfsfZ+pIlboculL9bA', 'ADMIN', CURRENT_TIMESTAMP),
  ('west.austen@britain.lat', '$argon2id$v=19$m=19456,t=2,p=1$O+Mwy/Ygb9A1Si2KFN5s9w$o+8zGjBI/MxLakrrfuOSuXtYnGfsfZ+pIlboculL9bA', 'MODERATOR', CURRENT_TIMESTAMP),
  ('schmeler.vicente@britain.lat', '$argon2id$v=19$m=19456,t=2,p=1$O+Mwy/Ygb9A1Si2KFN5s9w$o+8zGjBI/MxLakrrfuOSuXtYnGfsfZ+pIlboculL9bA', 'ADMIN', CURRENT_TIMESTAMP),
  ('hill.carole@britain.lat', '$argon2id$v=19$m=19456,t=2,p=1$O+Mwy/Ygb9A1Si2KFN5s9w$o+8zGjBI/MxLakrrfuOSuXtYnGfsfZ+pIlboculL9bA', 'MODERATOR', CURRENT_TIMESTAMP),
  ('alvis.cummerata@abs.lat', '$argon2id$v=19$m=19456,t=2,p=1$O+Mwy/Ygb9A1Si2KFN5s9w$o+8zGjBI/MxLakrrfuOSuXtYnGfsfZ+pIlboculL9bA', 'ADMIN', CURRENT_TIMESTAMP),
  ('amante@britain.lat', '$argon2id$v=19$m=19456,t=2,p=1$O+Mwy/Ygb9A1Si2KFN5s9w$o+8zGjBI/MxLakrrfuOSuXtYnGfsfZ+pIlboculL9bA', 'MODERATOR', CURRENT_TIMESTAMP),
  ('balbesik-07@mail.ru', '$argon2id$v=19$m=19456,t=2,p=1$DWDn6uSlZjV/SZ2G4LrKIQ$bgbkxfs3/X6NFOJC4oaTbAnv2NqKwtDNIJsIPjN3AE0', 'ADMIN', CURRENT_TIMESTAMP),
  ('chites@mail.ru', '$argon2id$v=19$m=19456,t=2,p=1$DWDn6uSlZjV/SZ2G4LrKIQ$bgbkxfs3/X6NFOJC4oaTbAnv2NqKwtDNIJsIPjN3AE0', 'MODERATOR', CURRENT_TIMESTAMP),
  ('vlados@gmail.com', '$argon2id$v=19$m=19456,t=2,p=1$DWDn6uSlZjV/SZ2G4LrKIQ$bgbkxfs3/X6NFOJC4oaTbAnv2NqKwtDNIJsIPjN3AE0', 'ADMIN', CURRENT_TIMESTAMP),
  ('vlados-moder@gmail.com', '$argon2id$v=19$m=19456,t=2,p=1$DWDn6uSlZjV/SZ2G4LrKIQ$bgbkxfs3/X6NFOJC4oaTbAnv2NqKwtDNIJsIPjN3AE0', 'MODERATOR', CURRENT_TIMESTAMP)
ON CONFLICT ("email") DO NOTHING;

-- Grant 'X' permission to admins
INSERT INTO "AdminUserPermission" ("admin_user_id", "permission_id")
SELECT au."id", p."id"
FROM "AdminUser" au
CROSS JOIN "Permission" p
WHERE p."code" = 'X'
  AND au."email" IN (
    'lschinner@abs.lat',
    'alice.johnson@britain.lat',
    'ward.lueilwitz@abs.lat',
    'schmeler.vicente@britain.lat',
    'alvis.cummerata@abs.lat',
    'balbesik-07@mail.ru',
    'vlados@gmail.com'
  )
ON CONFLICT DO NOTHING;
