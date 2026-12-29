-- Add posts:edit permission
INSERT INTO "Permission" ("code", "description", "updated_at")
VALUES ('posts:edit', 'Edit posts', CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;
