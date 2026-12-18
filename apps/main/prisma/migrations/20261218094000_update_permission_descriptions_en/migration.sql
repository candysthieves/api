-- Update Permission descriptions to English
UPDATE "Permission" SET "description" = 'View users', "updated_at" = CURRENT_TIMESTAMP WHERE "code" = 'users:read';
UPDATE "Permission" SET "description" = 'Delete users', "updated_at" = CURRENT_TIMESTAMP WHERE "code" = 'users:delete';
UPDATE "Permission" SET "description" = 'Block users', "updated_at" = CURRENT_TIMESTAMP WHERE "code" = 'users:block';
UPDATE "Permission" SET "description" = 'Unblock users', "updated_at" = CURRENT_TIMESTAMP WHERE "code" = 'users:unblock';
UPDATE "Permission" SET "description" = 'View posts', "updated_at" = CURRENT_TIMESTAMP WHERE "code" = 'posts:read';
UPDATE "Permission" SET "description" = 'Delete posts', "updated_at" = CURRENT_TIMESTAMP WHERE "code" = 'posts:delete';
UPDATE "Permission" SET "description" = 'View payments', "updated_at" = CURRENT_TIMESTAMP WHERE "code" = 'payments:read';
UPDATE "Permission" SET "description" = 'Grant Premium', "updated_at" = CURRENT_TIMESTAMP WHERE "code" = 'premium:grant';
UPDATE "Permission" SET "description" = 'Verify accounts', "updated_at" = CURRENT_TIMESTAMP WHERE "code" = 'verification:approve';
UPDATE "Permission" SET "description" = 'Manage roles', "updated_at" = CURRENT_TIMESTAMP WHERE "code" = 'roles:manage';
UPDATE "Permission" SET "description" = 'View audit log', "updated_at" = CURRENT_TIMESTAMP WHERE "code" = 'audit:read';
UPDATE "Permission" SET "description" = 'Full access', "updated_at" = CURRENT_TIMESTAMP WHERE "code" = 'X';
