-- Add roles:read permission
INSERT INTO "Permission" ("code", "description", "updated_at")
VALUES ('roles:read', 'View roles and admins', CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;
