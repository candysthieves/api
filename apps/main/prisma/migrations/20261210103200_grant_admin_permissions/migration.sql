INSERT INTO "AdminUserPermission" ("admin_user_id", "permission_id")
SELECT au."id", p."id"
FROM "AdminUser" au
CROSS JOIN "Permission" p
WHERE au."email" = 'admin@gmail.com'
ON CONFLICT ("admin_user_id", "permission_id") DO NOTHING;
