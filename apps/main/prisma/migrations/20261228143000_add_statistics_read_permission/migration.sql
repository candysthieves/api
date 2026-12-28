-- Add statistics:read permission
INSERT INTO "Permission" ("code", "description", "updated_at")
VALUES ('statistics:read', 'View statistics', CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;
